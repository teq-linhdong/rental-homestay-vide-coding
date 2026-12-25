package service

import (
	"testing"

	"happy-home/backend/internal/models"
)

// TestCanChangeStatusAllowsOnlyDocumentedAdminTransitions kiểm tra mọi cặp trạng thái (từ, đến) mà admin có thể gửi.
// Luật theo docs/design.md: chờ duyệt → xác nhận / từ chối / hủy; đã xác nhận → hủy / hoàn thành;
// hết hạn giữ chỗ và đơn đã kết thúc không đổi nữa. Trạng thái pending và expired không phải đích admin đặt.
func TestCanChangeStatusAllowsOnlyDocumentedAdminTransitions(t *testing.T) {
	t.Parallel()

	allowed := map[[2]string]bool{
		{models.BookingPending, models.BookingConfirmed}:   true,
		{models.BookingPending, models.BookingRejected}:    true,
		{models.BookingPending, models.BookingCancelled}:   true,
		{models.BookingConfirmed, models.BookingCancelled}: true,
		{models.BookingConfirmed, models.BookingCompleted}: true,
	}

	statuses := []string{
		models.BookingPending, models.BookingConfirmed, models.BookingRejected,
		models.BookingCancelled, models.BookingExpired, models.BookingCompleted,
	}
	targets := make([]string, 0, len(statuses)+1)
	targets = append(targets, statuses...)
	targets = append(targets, "trang-thai-la")

	for _, from := range statuses {
		for _, to := range targets {
			want := allowed[[2]string{from, to}]

			if got := canChangeStatus(from, to); got != want {
				t.Errorf("canChangeStatus(%q, %q) = %v, want %v", from, to, got, want)
			}
		}
	}
}

// TestNeedsReasonOnlyForRejectAndCancel: từ chối và hủy bắt buộc lý do; xác nhận và hoàn thành thì không.
func TestNeedsReasonOnlyForRejectAndCancel(t *testing.T) {
	t.Parallel()

	cases := map[string]bool{
		models.BookingRejected:  true,
		models.BookingCancelled: true,
		models.BookingConfirmed: false,
		models.BookingCompleted: false,
	}

	for to, want := range cases {
		if got := needsReason(to); got != want {
			t.Errorf("needsReason(%q) = %v, want %v", to, got, want)
		}
	}
}
