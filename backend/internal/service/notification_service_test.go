package service_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/mailer"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// fakeQueue giữ hàng đợi trong bộ nhớ và ghi lại kết quả từng thông báo.
type fakeQueue struct {
	pending  []models.Notification
	sent     []int64
	failures map[int64]failure
}

type failure struct {
	nextAttempt time.Time
	final       bool
	lastError   string
}

func (q *fakeQueue) ClaimDue(_ context.Context, _, _ time.Time, _ int) ([]models.Notification, error) {
	due := q.pending
	q.pending = nil
	for i := range due {
		due[i].Attempts++
	}

	return due, nil
}

func (q *fakeQueue) MarkSent(_ context.Context, id int64, _ time.Time) error {
	q.sent = append(q.sent, id)

	return nil
}

func (q *fakeQueue) MarkFailed(_ context.Context, id int64, next time.Time, final bool, lastError string) error {
	if q.failures == nil {
		q.failures = map[int64]failure{}
	}
	q.failures[id] = failure{nextAttempt: next, final: final, lastError: lastError}

	return nil
}

// fakeSender trả lỗi khi fail còn true, để mô phỏng dịch vụ email đang tắt.
type fakeSender struct {
	fail bool
	sent []mailer.Message
}

func (f *fakeSender) Send(_ context.Context, message mailer.Message) error {
	if f.fail {
		return errors.New("resend trả HTTP 503")
	}
	f.sent = append(f.sent, message)

	return nil
}

func testNowAt() time.Time {
	return time.Date(2026, 12, 25, 10, 0, 0, 0, time.UTC)
}

// Test này kiểm tra email gửi được thì được đánh dấu đã gửi, không còn trong hàng đợi.
func TestDeliverDueMarksSentWhenMailerSucceeds(t *testing.T) {
	queue := &fakeQueue{pending: []models.Notification{{ID: 7, Recipient: "khach@example.com", Subject: "s", Body: "b"}}}
	sender := &fakeSender{}
	svc := service.NewNotificationService(queue, sender, clock.NewFixed(testNowAt()))

	count, err := svc.DeliverDue(t.Context())
	if err != nil || count != 1 {
		t.Fatalf("DeliverDue() = %d, %v; muốn 1, nil", count, err)
	}
	if len(sender.sent) != 1 || sender.sent[0].To != "khach@example.com" {
		t.Errorf("email gửi = %+v, muốn một email tới khách", sender.sent)
	}
	if len(queue.sent) != 1 || queue.sent[0] != 7 {
		t.Errorf("MarkSent ids = %v, muốn [7]", queue.sent)
	}
}

// Test này kiểm tra khi dịch vụ email lỗi thì thông báo vẫn còn, được xếp lịch thử lại và không báo lỗi ra ngoài.
// Đây là điều kiện để đơn không mất khi email tắt.
func TestDeliverDueKeepsNotificationForRetryWhenMailerFails(t *testing.T) {
	queue := &fakeQueue{pending: []models.Notification{{ID: 3, Recipient: "a@example.com"}}}
	svc := service.NewNotificationService(queue, &fakeSender{fail: true}, clock.NewFixed(testNowAt()))

	if _, err := svc.DeliverDue(t.Context()); err != nil {
		t.Fatalf("DeliverDue() error = %v, muốn nil để vòng lặp tiếp tục", err)
	}

	got, ok := queue.failures[3]
	if !ok {
		t.Fatal("không có ghi nhận lỗi cho thông báo 3")
	}
	if got.final {
		t.Error("final = true ở lần thử đầu, muốn false để thử lại")
	}
	if want := testNowAt().Add(time.Minute); !got.nextAttempt.Equal(want) {
		t.Errorf("nextAttempt = %v, muốn %v (1 phút sau lần thử đầu)", got.nextAttempt, want)
	}
	if got.lastError == "" {
		t.Error("lastError rỗng, muốn ghi lý do để admin xem")
	}
}

// Test này kiểm tra thông báo hết số lần thử thì đánh dấu thất bại hẳn, không xếp lịch nữa.
func TestDeliverDueGivesUpAfterMaxAttempts(t *testing.T) {
	queue := &fakeQueue{pending: []models.Notification{{ID: 4, Recipient: "a@example.com", Attempts: 7}}}
	svc := service.NewNotificationService(queue, &fakeSender{fail: true}, clock.NewFixed(testNowAt()))

	if _, err := svc.DeliverDue(t.Context()); err != nil {
		t.Fatalf("DeliverDue() error = %v", err)
	}
	if got := queue.failures[4]; !got.final {
		t.Errorf("final = %v ở lần thử thứ 8, muốn true", got.final)
	}
}
