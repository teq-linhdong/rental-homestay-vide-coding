package repository_test

import (
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clientip"
	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

// newAdminBookingFixture dựng service như newBookingFixture và thêm một admin thật trong database,
// để lịch sử và nhật ký có khóa ngoại hợp lệ.
func newAdminBookingFixture(t *testing.T) (service.BookingService, *clock.Fixed, models.Admin, *pgxpool.Pool) {
	t.Helper()

	rooms, pool := seededRooms(t)
	fixed := clock.NewFixed(time.Date(2026, 12, 23, 9, 0, 0, 0, time.FixedZone("ICT", 7*60*60)))
	svc := service.NewBookingService(repository.NewBookingRepository(pool), rooms, fixed, testIPSecret)

	var admin models.Admin

	err := pool.QueryRow(t.Context(),
		`INSERT INTO admin_users (email, password_hash) VALUES ('quan-tri@example.com', 'khong-dung') RETURNING id, email`,
	).Scan(&admin.ID, &admin.Email)
	if err != nil {
		t.Fatalf("tạo admin: %v", err)
	}

	return svc, fixed, admin, pool
}

// createPendingBooking gửi một đơn chờ duyệt cho phòng mẫu, dùng để các test đổi trạng thái.
func createPendingBooking(t *testing.T, svc service.BookingService, key, phone string, checkIn, checkOut time.Time) models.Booking {
	t.Helper()

	ctx := clientip.NewContext(t.Context(), "203.0.113.90")

	booking, err := svc.CreateBooking(ctx, nightRequest(key, phone, checkIn, checkOut))
	if err != nil {
		t.Fatalf("CreateBooking(%s) error = %v", key, err)
	}

	return booking
}

// TestConfirmKeepsRoomBlockedAndRecordsHistory: xác nhận giữ nguyên lịch, ghi lịch sử có admin và nhật ký.
func TestConfirmKeepsRoomBlockedAndRecordsHistory(t *testing.T) {
	t.Parallel()

	svc, _, admin, pool := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0001", "0900000101", utcDay(2027, 5, 1), utcDay(2027, 5, 3))

	confirmed, err := svc.ConfirmBooking(t.Context(), admin, pending.Code)
	if err != nil {
		t.Fatalf("ConfirmBooking() error = %v", err)
	}

	if confirmed.Status != models.BookingConfirmed || confirmed.HoldExpiresAt == nil {
		t.Errorf("sau xác nhận = %q, hạn giữ %v; want confirmed (hạn giữ vẫn lưu trong database)", confirmed.Status, confirmed.HoldExpiresAt)
	}

	ctx := clientip.NewContext(t.Context(), "203.0.113.91")
	if _, err := svc.CreateBooking(ctx, nightRequest("key-admin-0002", "0900000102", utcDay(2027, 5, 1), utcDay(2027, 5, 3))); !errors.Is(err, models.ErrConflict) {
		t.Errorf("đặt trùng đơn đã xác nhận: error = %v, want models.ErrConflict", err)
	}

	history, err := svc.ListBookingHistory(t.Context(), pending.Code)
	if err != nil {
		t.Fatalf("ListBookingHistory() error = %v", err)
	}

	// Lịch sử tạo đơn dùng now() của database, còn thao tác admin dùng đồng hồ của ứng dụng; test này chỉ
	// kiểm tra dòng chuyển sang confirmed, không dựa vào thứ tự theo thời gian.
	var transition *models.BookingHistoryEntry
	for i := range history {
		if history[i].ToStatus == models.BookingConfirmed {
			transition = &history[i]
		}
	}

	if transition == nil || transition.FromStatus != models.BookingPending {
		t.Fatalf("lịch sử = %+v, want một dòng pending sang confirmed", history)
	}

	if transition.AdminEmail != admin.Email {
		t.Errorf("admin trong lịch sử = %q, want %q", transition.AdminEmail, admin.Email)
	}

	var audits int
	if err := pool.QueryRow(t.Context(),
		`SELECT count(*) FROM audit_events WHERE entity = 'booking' AND entity_id = $1 AND admin_user_id = $2`,
		pending.Code, admin.ID,
	).Scan(&audits); err != nil {
		t.Fatalf("đếm nhật ký: %v", err)
	}

	if audits != 1 {
		t.Errorf("nhật ký của đơn = %d dòng, want 1", audits)
	}
}

// TestRejectNeedsReasonAndFreesRoom: từ chối thiếu lý do bị từ chối; có lý do thì nhả lịch.
func TestRejectNeedsReasonAndFreesRoom(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0003", "0900000103", utcDay(2027, 5, 10), utcDay(2027, 5, 12))

	if _, err := svc.RejectBooking(t.Context(), admin, pending.Code, "   "); !errors.Is(err, models.ErrInvalidInput) {
		t.Fatalf("từ chối không có lý do: error = %v, want models.ErrInvalidInput", err)
	}

	rejected, err := svc.RejectBooking(t.Context(), admin, pending.Code, "Phòng đang sửa chữa")
	if err != nil {
		t.Fatalf("RejectBooking() error = %v", err)
	}

	if rejected.Status != models.BookingRejected {
		t.Errorf("trạng thái = %q, want rejected", rejected.Status)
	}

	ctx := clientip.NewContext(t.Context(), "203.0.113.92")
	if _, err := svc.CreateBooking(ctx, nightRequest("key-admin-0004", "0900000104", utcDay(2027, 5, 10), utcDay(2027, 5, 12))); err != nil {
		t.Errorf("sau khi từ chối, đặt lại cùng ngày: error = %v, want thành công", err)
	}
}

// TestCancelConfirmedFreesRoom: hủy đơn đã xác nhận nhả lịch ngay.
func TestCancelConfirmedFreesRoom(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0005", "0900000105", utcDay(2027, 6, 1), utcDay(2027, 6, 3))

	if _, err := svc.ConfirmBooking(t.Context(), admin, pending.Code); err != nil {
		t.Fatalf("ConfirmBooking() error = %v", err)
	}

	if _, err := svc.CancelBooking(t.Context(), admin, pending.Code, "Khách đổi lịch"); err != nil {
		t.Fatalf("CancelBooking() error = %v", err)
	}

	ctx := clientip.NewContext(t.Context(), "203.0.113.93")
	if _, err := svc.CreateBooking(ctx, nightRequest("key-admin-0006", "0900000106", utcDay(2027, 6, 1), utcDay(2027, 6, 3))); err != nil {
		t.Errorf("sau khi hủy đơn đã xác nhận, đặt lại: error = %v, want thành công", err)
	}
}

// TestCompletedBookingFreesRoom: hoàn thành đơn không giữ lịch nữa, nên khoảng đó đặt lại được.
// Lịch admin và tìm phòng trống đều coi đơn hoàn thành là không giữ lịch.
func TestCompletedBookingFreesRoom(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0009", "0900000109", utcDay(2027, 8, 1), utcDay(2027, 8, 3))

	if _, err := svc.ConfirmBooking(t.Context(), admin, pending.Code); err != nil {
		t.Fatalf("ConfirmBooking() error = %v", err)
	}

	if _, err := svc.CompleteBooking(t.Context(), admin, pending.Code); err != nil {
		t.Fatalf("CompleteBooking() error = %v", err)
	}

	ctx := clientip.NewContext(t.Context(), "203.0.113.94")
	if _, err := svc.CreateBooking(ctx, nightRequest("key-admin-0010", "0900000110", utcDay(2027, 8, 1), utcDay(2027, 8, 3))); err != nil {
		t.Errorf("sau khi hoàn thành đơn, đặt lại cùng ngày: error = %v, want thành công", err)
	}
}

// TestFinishedBookingCannotChangeStatus: đơn đã hoàn thành hoặc đã hủy không đổi trạng thái nữa.
func TestFinishedBookingCannotChangeStatus(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	completed := createPendingBooking(t, svc, "key-admin-0007", "0900000107", utcDay(2027, 7, 1), utcDay(2027, 7, 3))
	cancelled := createPendingBooking(t, svc, "key-admin-0008", "0900000108", utcDay(2027, 7, 10), utcDay(2027, 7, 12))

	if _, err := svc.ConfirmBooking(t.Context(), admin, completed.Code); err != nil {
		t.Fatalf("ConfirmBooking() error = %v", err)
	}

	if _, err := svc.CompleteBooking(t.Context(), admin, completed.Code); err != nil {
		t.Fatalf("CompleteBooking() error = %v", err)
	}

	if _, err := svc.CancelBooking(t.Context(), admin, completed.Code, "Đổi ý"); !errors.Is(err, models.ErrInvalidTransition) {
		t.Errorf("hủy đơn đã hoàn thành: error = %v, want models.ErrInvalidTransition", err)
	}

	if _, err := svc.CancelBooking(t.Context(), admin, cancelled.Code, "Khách hủy"); err != nil {
		t.Fatalf("CancelBooking() error = %v", err)
	}

	if _, err := svc.ConfirmBooking(t.Context(), admin, cancelled.Code); !errors.Is(err, models.ErrInvalidTransition) {
		t.Errorf("xác nhận đơn đã hủy: error = %v, want models.ErrInvalidTransition", err)
	}
}

// TestConfirmAfterHoldExpiredIsRejected: đơn quá hạn giữ chỗ chuyển sang hết hạn và không xác nhận được.
func TestConfirmAfterHoldExpiredIsRejected(t *testing.T) {
	t.Parallel()

	svc, fixed, admin, _ := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0009", "0900000109", utcDay(2027, 8, 1), utcDay(2027, 8, 3))

	fixed.Advance(13 * time.Hour)

	if _, err := svc.ConfirmBooking(t.Context(), admin, pending.Code); !errors.Is(err, models.ErrInvalidTransition) {
		t.Fatalf("xác nhận sau khi hết hạn giữ chỗ: error = %v, want models.ErrInvalidTransition", err)
	}

	expired, err := svc.GetAdminBooking(t.Context(), pending.Code)
	if err != nil {
		t.Fatalf("GetAdminBooking() error = %v", err)
	}

	if expired.Status != models.BookingExpired {
		t.Errorf("trạng thái = %q, want expired", expired.Status)
	}
}

// TestExpiredHoldEmailsCustomerOnlyWhenEmailKnown: đơn quá hạn có email thì được xếp một email hết hạn;
// đơn không có email thì không có email nào, và đơn vẫn chuyển sang hết hạn.
func TestExpiredHoldEmailsCustomerOnlyWhenEmailKnown(t *testing.T) {
	t.Parallel()

	svc, fixed, admin, pool := newAdminBookingFixture(t)
	withEmail := createPendingBooking(t, svc, "key-admin-0011", "0900000111", utcDay(2027, 9, 1), utcDay(2027, 9, 3))
	withoutEmail := createPendingBooking(t, svc, "key-admin-0012", "0900000112", utcDay(2027, 9, 10), utcDay(2027, 9, 12))

	if _, err := pool.Exec(t.Context(), `UPDATE bookings SET customer_email = '' WHERE id = $1`, withoutEmail.ID); err != nil {
		t.Fatalf("bỏ email của đơn: %v", err)
	}

	fixed.Advance(13 * time.Hour)

	// Xác nhận đơn quá hạn không thành công, nhưng trước đó hệ thống đã chuyển mọi đơn quá hạn sang hết hạn.
	if _, err := svc.ConfirmBooking(t.Context(), admin, withEmail.Code); !errors.Is(err, models.ErrInvalidTransition) {
		t.Fatalf("xác nhận đơn quá hạn: error = %v, want models.ErrInvalidTransition", err)
	}

	rows, err := pool.Query(t.Context(),
		`SELECT booking_id, recipient, payload->>'subject' FROM notifications WHERE kind = $1`, models.NotificationBookingExpired)
	if err != nil {
		t.Fatalf("đọc thông báo hết hạn: %v", err)
	}
	defer rows.Close()

	type sent struct {
		bookingID int64
		recipient string
		subject   string
	}

	var got []sent
	for rows.Next() {
		var s sent
		if err := rows.Scan(&s.bookingID, &s.recipient, &s.subject); err != nil {
			t.Fatalf("quét thông báo: %v", err)
		}

		got = append(got, s)
	}

	if err := rows.Err(); err != nil {
		t.Fatalf("đọc thông báo: %v", err)
	}

	if len(got) != 1 {
		t.Fatalf("số email hết hạn = %d, want 1 (chỉ đơn có email): %+v", len(got), got)
	}

	if got[0].bookingID != withEmail.ID || got[0].recipient != "a@example.com" {
		t.Errorf("email hết hạn = %+v, want gửi tới a@example.com cho đơn %d", got[0], withEmail.ID)
	}

	if !strings.Contains(got[0].subject, withEmail.Code) {
		t.Errorf("tiêu đề = %q, want chứa mã đơn %s", got[0].subject, withEmail.Code)
	}

	expired, err := svc.GetAdminBooking(t.Context(), withoutEmail.Code)
	if err != nil {
		t.Fatalf("GetAdminBooking() error = %v", err)
	}

	if expired.Status != models.BookingExpired {
		t.Errorf("đơn không email: trạng thái = %q, want expired", expired.Status)
	}
}

// TestUnknownBookingIsNotFound: mã đơn không có thì trả models.ErrNotFound.
func TestUnknownBookingIsNotFound(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)

	if _, err := svc.GetAdminBooking(t.Context(), "HH-ZZZZZZ"); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("GetAdminBooking() error = %v, want models.ErrNotFound", err)
	}

	if _, err := svc.ConfirmBooking(t.Context(), admin, "HH-ZZZZZZ"); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("ConfirmBooking() error = %v, want models.ErrNotFound", err)
	}
}

// TestListFiltersByStatusAndCountsTotal: danh sách lọc đúng trạng thái và đếm đúng tổng.
func TestListFiltersByStatusAndCountsTotal(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	confirmed := createPendingBooking(t, svc, "key-admin-0010", "0900000110", utcDay(2027, 9, 1), utcDay(2027, 9, 3))
	createPendingBooking(t, svc, "key-admin-0011", "0900000111", utcDay(2027, 9, 10), utcDay(2027, 9, 12))

	if _, err := svc.ConfirmBooking(t.Context(), admin, confirmed.Code); err != nil {
		t.Fatalf("ConfirmBooking() error = %v", err)
	}

	pendingOnly, err := svc.ListAdminBookings(t.Context(), "", models.BookingPending, 1)
	if err != nil {
		t.Fatalf("ListAdminBookings(pending) error = %v", err)
	}

	if pendingOnly.Total != 1 || len(pendingOnly.Items) != 1 || pendingOnly.Items[0].Status != models.BookingPending {
		t.Errorf("đơn chờ duyệt = %+v, want đúng 1 đơn pending", pendingOnly)
	}

	all, err := svc.ListAdminBookings(t.Context(), "", "", 1)
	if err != nil {
		t.Fatalf("ListAdminBookings(all) error = %v", err)
	}

	if all.Total != 2 {
		t.Errorf("tổng = %d, want 2", all.Total)
	}

	// Hai đơn đều ở phòng mẫu thuộc cơ sở ho-tay; cơ sở khác không có đơn nào.
	inBranch, err := svc.ListAdminBookings(t.Context(), "ho-tay", "", 1)
	if err != nil {
		t.Fatalf("ListAdminBookings(ho-tay) error = %v", err)
	}

	if inBranch.Total != 2 {
		t.Errorf("tổng của cơ sở ho-tay = %d, want 2", inBranch.Total)
	}

	otherBranch, err := svc.ListAdminBookings(t.Context(), "hoan-kiem", "", 1)
	if err != nil {
		t.Fatalf("ListAdminBookings(hoan-kiem) error = %v", err)
	}

	if otherBranch.Total != 0 {
		t.Errorf("tổng của cơ sở hoan-kiem = %d, want 0", otherBranch.Total)
	}

	if _, err := svc.ListAdminBookings(t.Context(), "", "khong-co", 1); !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("trạng thái lạ: error = %v, want models.ErrInvalidInput", err)
	}
}

// TestAdminDetailShowsNightPriceLines: chi tiết đơn theo đêm có giá từng đêm, tổng bằng giá đã chốt.
func TestAdminDetailShowsNightPriceLines(t *testing.T) {
	t.Parallel()

	svc, _, _, _ := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-admin-0009", "0900000109", utcDay(2027, 7, 1), utcDay(2027, 7, 3))

	detail, err := svc.GetAdminBooking(t.Context(), pending.Code)
	if err != nil {
		t.Fatalf("GetAdminBooking() error = %v", err)
	}

	if len(detail.Lines) != 2 {
		t.Fatalf("len(Lines) = %d, want 2 đêm", len(detail.Lines))
	}

	var sum int64
	for _, line := range detail.Lines {
		sum += line.Amount
	}

	if sum != detail.TotalVND {
		t.Errorf("tổng các dòng = %d, want TotalVND %d", sum, detail.TotalVND)
	}

	if !detail.Lines[0].StayDate.Equal(utcDay(2027, 7, 1)) {
		t.Errorf("đêm đầu = %s, want 2027-07-01", detail.Lines[0].StayDate)
	}
}
