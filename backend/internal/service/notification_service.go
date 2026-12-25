package service

import (
	"context"
	"fmt"
	"time"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/mailer"
	"happy-home/backend/internal/repository"
)

// NotificationService gửi các email đã xếp hàng.
type NotificationService interface {
	// DeliverDue gửi một lượt các thông báo đến hạn và trả số thông báo đã xử lý. Lỗi gửi được ghi lại để thử lại, không trả ra ngoài.
	DeliverDue(ctx context.Context) (int, error)
}

const (
	notificationBatch       = 20
	notificationLease       = 5 * time.Minute
	notificationMaxAttempts = 8
)

type notificationService struct {
	repository repository.NotificationRepository
	mailer     mailer.Mailer
	clock      clock.Clock
}

// NewNotificationService tạo NotificationService.
func NewNotificationService(notifications repository.NotificationRepository, sender mailer.Mailer, appClock clock.Clock) NotificationService {
	return &notificationService{repository: notifications, mailer: sender, clock: appClock}
}

func (s *notificationService) DeliverDue(ctx context.Context) (int, error) {
	now := s.clock.Now()

	due, err := s.repository.ClaimDue(ctx, now, now.Add(notificationLease), notificationBatch)
	if err != nil {
		return 0, fmt.Errorf("deliver due: %w", err)
	}

	for _, notification := range due {
		sendErr := s.mailer.Send(ctx, mailer.Message{To: notification.Recipient, Subject: notification.Subject, Text: notification.Body})
		if sendErr == nil {
			if err := s.repository.MarkSent(ctx, notification.ID, now); err != nil {
				return 0, fmt.Errorf("deliver due: %w", err)
			}

			continue
		}

		// Lùi dần: 1, 4, 9... phút giữa các lần thử. Hết số lần thử thì đánh dấu thất bại, đơn vẫn còn nguyên.
		final := notification.Attempts >= notificationMaxAttempts
		next := now.Add(time.Duration(notification.Attempts*notification.Attempts) * time.Minute)
		if err := s.repository.MarkFailed(ctx, notification.ID, next, final, sendErr.Error()); err != nil {
			return 0, fmt.Errorf("deliver due: %w", err)
		}
	}

	return len(due), nil
}
