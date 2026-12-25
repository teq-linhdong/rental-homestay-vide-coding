// Package worker chạy các việc nền của API.
package worker

import (
	"context"
	"log/slog"
	"time"

	"happy-home/backend/internal/service"
)

// RunNotifications gửi email đến hạn mỗi chu kỳ cho đến khi ctx bị hủy. Lỗi chỉ ghi log, không dừng vòng lặp.
func RunNotifications(ctx context.Context, notifications service.NotificationService, logger *slog.Logger, every time.Duration) {
	ticker := time.NewTicker(every)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			sent, err := notifications.DeliverDue(ctx)
			if err != nil {
				logger.ErrorContext(ctx, "gửi thông báo lỗi", slog.Any("error", err))

				continue
			}
			if sent > 0 {
				logger.InfoContext(ctx, "đã xử lý thông báo", slog.Int("count", sent))
			}
		}
	}
}
