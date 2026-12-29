package repository_test

import (
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"

	"happy-home/backend/internal/clientip"
	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

const testIPSecret = "test-secret"

// newBookingFixture dựng service trên database đã seed. Đồng hồ bắt đầu lúc 9:00 ngày 23/12/2026 giờ Việt Nam.
func newBookingFixture(t *testing.T) (service.BookingService, *clock.Fixed) {
	t.Helper()

	rooms, pool := seededRooms(t)
	start := time.Date(2026, 12, 23, 9, 0, 0, 0, time.FixedZone("ICT", 7*60*60))
	fixed := clock.NewFixed(start)

	return service.NewBookingService(repository.NewBookingRepository(pool), rooms, fixed, testIPSecret), fixed
}

func nightRequest(key, phone string, checkIn, checkOut time.Time) models.BookingRequest {
	return models.BookingRequest{
		RoomSlug:       "phong-ban-cong",
		Quote:          models.QuoteRequest{Kind: models.StayNight, CheckIn: checkIn, CheckOut: checkOut},
		Guests:         2,
		CustomerName:   "Nguyễn Văn A",
		CustomerPhone:  phone,
		CustomerEmail:  "a@example.com",
		IdempotencyKey: key,
	}
}

func utcDay(y int, m time.Month, d int) time.Time {
	return time.Date(y, m, d, 0, 0, 0, 0, time.UTC)
}

// TestCreateBookingIsPendingAndReplaysSameKey: đơn mới chờ duyệt có giữ chỗ; gửi lại cùng khóa trả đơn cũ.
func TestCreateBookingIsPendingAndReplaysSameKey(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.10")
	req := nightRequest("key-replay-0001", "0900000001", utcDay(2026, 12, 24), utcDay(2026, 12, 26))

	first, err := svc.CreateBooking(ctx, req)
	if err != nil {
		t.Fatalf("CreateBooking() error = %v", err)
	}

	if first.Status != models.BookingPending || first.HoldExpiresAt == nil {
		t.Fatalf("đơn mới = trạng thái %q, hạn giữ %v; want pending có hạn giữ", first.Status, first.HoldExpiresAt)
	}

	replay, err := svc.CreateBooking(ctx, req)
	if err != nil {
		t.Fatalf("gửi lại: error = %v", err)
	}

	if replay.Code != first.Code {
		t.Errorf("gửi lại tạo đơn mới %s, want %s", replay.Code, first.Code)
	}
}

// TestSameKeyWithDifferentRequestIsConflict: dùng lại khóa cho yêu cầu khác bị từ chối.
func TestSameKeyWithDifferentRequestIsConflict(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.11")

	if _, err := svc.CreateBooking(ctx, nightRequest("key-diff-0001", "0900000002", utcDay(2026, 12, 24), utcDay(2026, 12, 26))); err != nil {
		t.Fatalf("CreateBooking() error = %v", err)
	}

	_, err := svc.CreateBooking(ctx, nightRequest("key-diff-0001", "0900000002", utcDay(2027, 1, 5), utcDay(2027, 1, 7)))
	if !errors.Is(err, models.ErrConflict) {
		t.Errorf("khóa dùng cho yêu cầu khác: error = %v, want models.ErrConflict", err)
	}
}

// TestSimultaneousBookingsOfSameRoomOnlyOneSucceeds: hai khách khác nhau đặt cùng đêm cùng lúc, chỉ một đơn được nhận.
func TestSimultaneousBookingsOfSameRoomOnlyOneSucceeds(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)

	const requests = 2

	var (
		wg      sync.WaitGroup
		start   = make(chan struct{})
		mu      sync.Mutex
		results []error
	)

	for i := range requests {
		wg.Add(1)

		go func() {
			defer wg.Done()

			<-start

			ctx := clientip.NewContext(t.Context(), fmt.Sprintf("203.0.113.%d", 20+i))
			req := nightRequest(fmt.Sprintf("key-race-%04d", i), fmt.Sprintf("090000010%d", i), utcDay(2027, 2, 1), utcDay(2027, 2, 3))

			_, err := svc.CreateBooking(ctx, req)

			mu.Lock()
			results = append(results, err)
			mu.Unlock()
		}()
	}

	close(start)
	wg.Wait()

	succeeded := 0

	for _, err := range results {
		switch {
		case err == nil:
			succeeded++
		case errors.Is(err, models.ErrConflict):
		default:
			t.Errorf("lỗi không phải trùng lịch: %v", err)
		}
	}

	if succeeded != 1 {
		t.Errorf("số đơn thành công = %d, want đúng 1", succeeded)
	}
}

// TestBookingAfterCheckOutIsAccepted: khách mới nhận đúng ngày khách cũ trả.
func TestBookingAfterCheckOutIsAccepted(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.30")

	if _, err := svc.CreateBooking(ctx, nightRequest("key-adj-0001", "0900000030", utcDay(2027, 3, 1), utcDay(2027, 3, 3))); err != nil {
		t.Fatalf("đơn đầu: %v", err)
	}

	if _, err := svc.CreateBooking(ctx, nightRequest("key-adj-0002", "0900000031", utcDay(2027, 3, 3), utcDay(2027, 3, 5))); err != nil {
		t.Errorf("đơn nhận đúng ngày trả: error = %v, want thành công", err)
	}
}

// TestHeldBookingExpiresAndFreesTheRoom: đơn chờ quá hạn giữ chỗ thì nhả lịch cho khách sau.
func TestHeldBookingExpiresAndFreesTheRoom(t *testing.T) {
	t.Parallel()

	svc, fixed := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.40")
	stay := nightRequest("key-hold-0001", "0900000040", utcDay(2027, 4, 1), utcDay(2027, 4, 3))

	first, err := svc.CreateBooking(ctx, stay)
	if err != nil {
		t.Fatalf("đơn đầu: %v", err)
	}

	if _, err := svc.CreateBooking(ctx, nightRequest("key-hold-0002", "0900000041", utcDay(2027, 4, 1), utcDay(2027, 4, 3))); !errors.Is(err, models.ErrConflict) {
		t.Fatalf("trước khi hết hạn: error = %v, want models.ErrConflict", err)
	}

	fixed.Advance(13 * time.Hour)

	if _, err := svc.CreateBooking(ctx, nightRequest("key-hold-0003", "0900000042", utcDay(2027, 4, 1), utcDay(2027, 4, 3))); err != nil {
		t.Fatalf("sau khi hết hạn giữ chỗ: error = %v, want thành công", err)
	}

	expired, err := svc.LookupBooking(ctx, first.Code, "0900000040")
	if err != nil {
		t.Fatalf("tra cứu đơn cũ: %v", err)
	}

	if expired.Status != models.BookingExpired {
		t.Errorf("đơn cũ sau 13 giờ = %q, want expired", expired.Status)
	}
}

// TestPendingLimitPerPhone: số điện thoại có ba đơn chờ thì đơn thứ tư bị giới hạn.
func TestPendingLimitPerPhone(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.50")

	for i := range 3 {
		day := utcDay(2027, 5, 1+i*2)
		if _, err := svc.CreateBooking(ctx, nightRequest(fmt.Sprintf("key-pend-%04d", i), "0900000050", day, day.AddDate(0, 0, 1))); err != nil {
			t.Fatalf("đơn %d: %v", i+1, err)
		}
	}

	_, err := svc.CreateBooking(ctx, nightRequest("key-pend-0009", "0900000050", utcDay(2027, 5, 20), utcDay(2027, 5, 21)))
	if !errors.Is(err, models.ErrRateLimited) {
		t.Errorf("đơn thứ tư cùng số điện thoại: error = %v, want models.ErrRateLimited", err)
	}
}

// TestSubmissionLimitPerIP: một IP gửi tối đa mười yêu cầu mỗi giờ, yêu cầu thứ mười một bị giới hạn.
func TestSubmissionLimitPerIP(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.60")

	for i := range 10 {
		day := utcDay(2027, 6, 1).AddDate(0, 0, i*2)
		if _, err := svc.CreateBooking(ctx, nightRequest(fmt.Sprintf("key-ip-%04d", i), fmt.Sprintf("09000001%02d", i), day, day.AddDate(0, 0, 1))); err != nil {
			t.Fatalf("yêu cầu %d: %v", i+1, err)
		}
	}

	day := utcDay(2027, 7, 1)

	_, err := svc.CreateBooking(ctx, nightRequest("key-ip-0099", "0900000199", day, day.AddDate(0, 0, 1)))
	if !errors.Is(err, models.ErrRateLimited) {
		t.Errorf("yêu cầu thứ mười một từ một IP: error = %v, want models.ErrRateLimited", err)
	}
}

// TestLookupNeedsCodeAndMatchingPhone: tra cứu cần đúng mã và đúng số điện thoại.
func TestLookupNeedsCodeAndMatchingPhone(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.70")

	created, err := svc.CreateBooking(ctx, nightRequest("key-look-0001", "0900000070", utcDay(2027, 8, 1), utcDay(2027, 8, 3)))
	if err != nil {
		t.Fatalf("CreateBooking() error = %v", err)
	}

	if _, err := svc.LookupBooking(ctx, created.Code, "0900000071"); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("sai số điện thoại: error = %v, want models.ErrNotFound", err)
	}

	found, err := svc.LookupBooking(ctx, created.Code, "0900000070")
	if err != nil {
		t.Fatalf("đúng mã và số điện thoại: error = %v", err)
	}

	if found.RoomName == "" || found.TotalVND == 0 || found.HoldExpiresAt == nil {
		t.Errorf("đơn tra cứu thiếu thông tin: phòng %q, giá %d", found.RoomName, found.TotalVND)
	}
}

// TestGuestsAboveCapacityAreRejected: số khách vượt sức chứa của phòng bị từ chối trước khi giữ chỗ.
func TestGuestsAboveCapacityAreRejected(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.80")

	req := nightRequest("key-cap-0001", "0900000080", utcDay(2027, 9, 1), utcDay(2027, 9, 2))
	req.Guests = 6

	if _, err := svc.CreateBooking(ctx, req); !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("vượt sức chứa: error = %v, want models.ErrInvalidInput", err)
	}
}

// TestHourlyBookingStoresHoursAndReplays: đơn theo giờ ghi đúng giờ bắt đầu và số giờ, gửi lại trả cùng đơn.
func TestHourlyBookingStoresHoursAndReplays(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.90")
	req := models.BookingRequest{
		RoomSlug:       "phong-ban-cong",
		Quote:          models.QuoteRequest{Kind: models.StayHour, Date: utcDay(2027, 10, 5), StartHour: 10, Hours: 3},
		Guests:         2,
		CustomerName:   "Trần Thị B",
		CustomerPhone:  "0900000090",
		CustomerEmail:  "b@example.com",
		IdempotencyKey: "key-hour-0001",
	}

	created, err := svc.CreateBooking(ctx, req)
	if err != nil {
		t.Fatalf("CreateBooking(theo giờ) error = %v", err)
	}

	found, err := svc.LookupBooking(ctx, created.Code, "0900000090")
	if err != nil {
		t.Fatalf("LookupBooking() error = %v", err)
	}

	if found.StayKind != models.StayHour || found.StartHour != 10 || found.Hours != 3 {
		t.Errorf("đơn giờ = kiểu %q, bắt đầu %d, %d giờ; want hour, 10, 3", found.StayKind, found.StartHour, found.Hours)
	}

	if found.TotalVND != 450000 {
		t.Errorf("giá đơn giờ = %d, want 450000 (combo 2h cộng 1 giờ chạm trần giá ngày)", found.TotalVND)
	}

	replay, err := svc.CreateBooking(ctx, req)
	if err != nil || replay.Code != created.Code {
		t.Errorf("gửi lại đơn giờ = %q, %v; want cùng mã %s", replay.Code, err, created.Code)
	}
}

// TestReplayWithChangedDetailsIsConflict: gửi lại cùng khóa nhưng đổi tên khách bị coi là yêu cầu khác.
func TestReplayWithChangedDetailsIsConflict(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.95")
	req := nightRequest("key-changed-01", "0900000095", utcDay(2027, 11, 1), utcDay(2027, 11, 2))

	if _, err := svc.CreateBooking(ctx, req); err != nil {
		t.Fatalf("CreateBooking() error = %v", err)
	}

	req.CustomerName = "Khách khác"

	if _, err := svc.CreateBooking(ctx, req); !errors.Is(err, models.ErrConflict) {
		t.Errorf("đổi tên khách khi gửi lại: error = %v, want models.ErrConflict", err)
	}
}

// TestDailyLimitPerPhoneCountsExpiredRequests: đơn đã hết hạn không còn chờ, nhưng vẫn tính vào số lần gửi trong ngày.
func TestDailyLimitPerPhoneCountsExpiredRequests(t *testing.T) {
	t.Parallel()

	svc, fixed := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.100")

	for i := range 3 {
		day := utcDay(2027, 12, 1+i*2)
		if _, err := svc.CreateBooking(ctx, nightRequest(fmt.Sprintf("key-day-%04d", i), "0900000100", day, day.AddDate(0, 0, 1))); err != nil {
			t.Fatalf("đơn %d: %v", i+1, err)
		}
	}

	// Ba đơn hết hạn giữ chỗ, nên không còn đơn chờ; vẫn còn trong cửa sổ 24 giờ.
	fixed.Advance(13 * time.Hour)

	for i := range 2 {
		day := utcDay(2027, 12, 10+i*2)
		if _, err := svc.CreateBooking(ctx, nightRequest(fmt.Sprintf("key-day-%04d", 10+i), "0900000100", day, day.AddDate(0, 0, 1))); err != nil {
			t.Fatalf("đơn sau khi hết hạn %d: %v", i+1, err)
		}
	}

	day := utcDay(2027, 12, 20)

	_, err := svc.CreateBooking(ctx, nightRequest("key-day-0020", "0900000100", day, day.AddDate(0, 0, 1)))
	if !errors.Is(err, models.ErrRateLimited) {
		t.Errorf("lần gửi thứ sáu trong ngày: error = %v, want models.ErrRateLimited", err)
	}
}

// TestOvernightBookingHoldsTheRoomUntilNextMorning: combo đêm lưu đúng kiểu, gửi lại trả cùng đơn, giữ lịch tới 09:00 hôm sau.
func TestOvernightBookingHoldsTheRoomUntilNextMorning(t *testing.T) {
	t.Parallel()

	svc, _ := newBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.95")
	req := nightRequest("key-night-0001", "0900000095", time.Time{}, time.Time{})
	req.Quote = models.QuoteRequest{Kind: models.StayOvernight, Date: utcDay(2027, 12, 31)}

	created, err := svc.CreateBooking(ctx, req)
	if err != nil {
		t.Fatalf("CreateBooking(combo đêm) error = %v", err)
	}

	found, err := svc.LookupBooking(ctx, created.Code, "0900000095")
	if err != nil {
		t.Fatalf("LookupBooking() error = %v", err)
	}

	if found.StayKind != models.StayOvernight || found.TotalVND != 520000 {
		t.Errorf("đơn = kiểu %q, %d đồng; want overnight, 520000 (chạm trần giá thứ 6)", found.StayKind, found.TotalVND)
	}

	replay, err := svc.CreateBooking(ctx, req)
	if err != nil || replay.Code != created.Code {
		t.Errorf("gửi lại = %q, %v; want cùng mã %s", replay.Code, err, created.Code)
	}

	morning := nightRequest("key-night-0002", "0900000096", time.Time{}, time.Time{})
	morning.Quote = models.QuoteRequest{Kind: models.StayHour, Date: utcDay(2028, 1, 1), StartHour: 8, Hours: 2}

	if _, err := svc.CreateBooking(ctx, morning); !errors.Is(err, models.ErrConflict) {
		t.Errorf("08:00 hôm sau: error = %v, want models.ErrConflict", err)
	}
}

// TestPastStayIsRejectedForCustomersButNotForAdmin: khách không đặt được thời gian đã qua; quản trị ghi lùi được.
// Đơn đã nhận vẫn trả lại đúng khi khách gửi lại cùng khóa sau giờ bắt đầu.
func TestPastStayIsRejectedForCustomersButNotForAdmin(t *testing.T) {
	t.Parallel()

	svc, fixed, admin, _ := newAdminBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.97")

	past := nightRequest("key-past-0001", "0900000097", utcDay(2026, 12, 20), utcDay(2026, 12, 21))
	if _, err := svc.CreateBooking(ctx, past); !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("khách đặt ngày đã qua: error = %v, want models.ErrInvalidInput", err)
	}

	soon := nightRequest("key-past-0002", "0900000098", utcDay(2026, 12, 23), utcDay(2026, 12, 24))
	created, err := svc.CreateBooking(ctx, soon)
	if err != nil {
		t.Fatalf("CreateBooking(hôm nay) error = %v", err)
	}

	fixed.Advance(20 * time.Hour)

	replay, err := svc.CreateBooking(ctx, soon)
	if err != nil || replay.Code != created.Code {
		t.Errorf("gửi lại sau nửa đêm = %q, %v; want cùng mã %s", replay.Code, err, created.Code)
	}

	past.IdempotencyKey = "key-past-0003"
	if _, err := svc.CreateAdminBooking(ctx, admin, past); err != nil {
		t.Errorf("quản trị ghi lùi: error = %v, want nil", err)
	}
}
