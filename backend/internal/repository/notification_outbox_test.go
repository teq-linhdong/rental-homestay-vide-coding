package repository_test

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/mailer"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/internal/service"
)

// outageMailer mô phỏng dịch vụ email đang tắt: mọi lần gửi đều lỗi.
type outageMailer struct{ sent []mailer.Message }

func (m *outageMailer) Send(_ context.Context, msg mailer.Message) error {
	m.sent = append(m.sent, msg)

	return errors.New("resend trả HTTP 503")
}

// recordingMailer ghi lại email đã gửi thành công.
type recordingMailer struct{ sent []mailer.Message }

func (m *recordingMailer) Send(_ context.Context, msg mailer.Message) error {
	m.sent = append(m.sent, msg)

	return nil
}

// Test này kiểm tra tạo đơn web xếp hàng email cho mọi admin và email xác nhận đã nhận cho khách, trong cùng giao dịch.
func TestNewWebBookingQueuesAdminAndCustomerEmails(t *testing.T) {
	t.Parallel()

	svc, _, _, pool := newAdminBookingFixture(t)
	booking := createPendingBooking(t, svc, "key-outbox-0001", "0900000201", utcDay(2027, 6, 10), utcDay(2027, 6, 12))

	got := queuedKinds(t, pool, booking.ID)
	want := map[string]string{
		models.NotificationBookingReceivedAdmin:    "quan-tri@example.com",
		models.NotificationBookingReceivedCustomer: "a@example.com",
	}
	if len(got) != len(want) {
		t.Fatalf("thông báo xếp hàng = %v, muốn %v", got, want)
	}
	for kind, recipient := range want {
		if got[kind] != recipient {
			t.Errorf("thông báo %s gửi tới %q, muốn %q", kind, got[kind], recipient)
		}
	}
}

// Test này kiểm tra từ chối đơn xếp hàng email cho khách kèm lý do admin nhập.
func TestRejectQueuesCustomerEmailWithReason(t *testing.T) {
	t.Parallel()

	svc, _, admin, pool := newAdminBookingFixture(t)
	pending := createPendingBooking(t, svc, "key-outbox-0002", "0900000202", utcDay(2027, 6, 14), utcDay(2027, 6, 16))

	if _, err := svc.RejectBooking(t.Context(), admin, pending.Code, "Phòng đang sửa chữa"); err != nil {
		t.Fatalf("RejectBooking() error = %v", err)
	}

	var body string
	err := pool.QueryRow(t.Context(),
		`SELECT payload->>'body' FROM notifications WHERE booking_id = $1 AND kind = $2`,
		pending.ID, models.NotificationBookingRejected,
	).Scan(&body)
	if err != nil {
		t.Fatalf("đọc thông báo từ chối: %v", err)
	}
	if want := "Lý do: Phòng đang sửa chữa"; !containsLine(body, want) {
		t.Errorf("nội dung thiếu %q:\n%s", want, body)
	}
}

// Test này kiểm tra email lỗi không làm mất đơn: thông báo còn nằm chờ, và khi dịch vụ hoạt động lại thì được gửi.
func TestNotificationsSurviveMailOutageAndSendLater(t *testing.T) {
	t.Parallel()

	svc, fixed, _, pool := newAdminBookingFixture(t)
	booking := createPendingBooking(t, svc, "key-outbox-0003", "0900000203", utcDay(2027, 6, 18), utcDay(2027, 6, 20))
	notifications := repository.NewNotificationRepository(pool)

	// Đưa hạn của thông báo về trước đồng hồ của fixture, để lần gửi đầu tiên thật sự đến hạn.
	if _, err := pool.Exec(t.Context(),
		`UPDATE notifications SET next_attempt_at = $1 WHERE booking_id = $2`, fixed.Now().Add(-time.Minute), booking.ID,
	); err != nil {
		t.Fatalf("đặt hạn thông báo: %v", err)
	}

	down := service.NewNotificationService(notifications, &outageMailer{}, fixed)
	if _, err := down.DeliverDue(t.Context()); err != nil {
		t.Fatalf("DeliverDue() khi email lỗi: error = %v, muốn nil", err)
	}

	var pendingTried int
	if err := pool.QueryRow(t.Context(),
		`SELECT count(*) FROM notifications WHERE booking_id = $1 AND status = 'pending' AND attempts = 1`, booking.ID,
	).Scan(&pendingTried); err != nil {
		t.Fatalf("đếm thông báo chờ: %v", err)
	}
	if pendingTried != 2 {
		t.Fatalf("sau khi email lỗi có %d thông báo chờ đã thử 1 lần, muốn 2", pendingTried)
	}

	// Lần thử kế tiếp phải nằm sau thời điểm hiện tại, nên phải đẩy đồng hồ tới để thông báo đến hạn lại.
	later := clock.NewFixed(fixed.Now().Add(time.Hour))
	up := &recordingMailer{}
	if _, err := service.NewNotificationService(notifications, up, later).DeliverDue(t.Context()); err != nil {
		t.Fatalf("DeliverDue() khi email hoạt động lại: error = %v", err)
	}
	if len(up.sent) != 2 {
		t.Errorf("số email đã gửi sau khi phục hồi = %d, muốn 2", len(up.sent))
	}
}

// queuedKinds trả loại thông báo của đơn kèm người nhận, để kiểm tra đúng những gì đã xếp hàng.
func queuedKinds(t *testing.T, pool *pgxpool.Pool, bookingID int64) map[string]string {
	t.Helper()

	rows, err := pool.Query(t.Context(), `SELECT kind, recipient FROM notifications WHERE booking_id = $1`, bookingID)
	if err != nil {
		t.Fatalf("đọc hàng đợi: %v", err)
	}
	defer rows.Close()

	queued := map[string]string{}
	for rows.Next() {
		var kind, recipient string
		if err := rows.Scan(&kind, &recipient); err != nil {
			t.Fatalf("quét hàng đợi: %v", err)
		}
		queued[kind] = recipient
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("lặp hàng đợi: %v", err)
	}

	return queued
}

func containsLine(body, want string) bool {
	return strings.Contains(body, want)
}
