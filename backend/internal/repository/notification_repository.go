package repository

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository/db"
)

type notificationRepository struct {
	queries *db.Queries
}

// NewNotificationRepository tạo NotificationRepository từ pool.
func NewNotificationRepository(pool *pgxpool.Pool) NotificationRepository {
	return &notificationRepository{queries: db.New(pool)}
}

func (r *notificationRepository) ClaimDue(ctx context.Context, now, leaseUntil time.Time, batch int) ([]models.Notification, error) {
	if batch < 1 || batch > math.MaxInt32 {
		return nil, fmt.Errorf("claim notifications: batch %d ngoài khoảng: %w", batch, models.ErrInvalidInput)
	}

	rows, err := r.queries.ClaimDueNotifications(ctx, db.ClaimDueNotificationsParams{
		LeaseUntil: timestamptz(leaseUntil),
		Now:        timestamptz(now),
		BatchSize:  int32(batch),
	})
	if err != nil {
		return nil, fmt.Errorf("claim notifications: %w", err)
	}

	notifications := make([]models.Notification, 0, len(rows))
	for _, row := range rows {
		var content struct {
			Subject string `json:"subject"`
			Body    string `json:"body"`
		}
		if err := json.Unmarshal(row.Payload, &content); err != nil {
			return nil, fmt.Errorf("notification %d payload: %w", row.ID, err)
		}

		notifications = append(notifications, models.Notification{
			ID: row.ID, Recipient: row.Recipient, Kind: row.Kind,
			Subject: content.Subject, Body: content.Body, Attempts: int(row.Attempts),
		})
	}

	return notifications, nil
}

func (r *notificationRepository) MarkSent(ctx context.Context, id int64, at time.Time) error {
	if err := r.queries.MarkNotificationSent(ctx, db.MarkNotificationSentParams{SentAt: timestamptz(at), ID: id}); err != nil {
		return fmt.Errorf("mark notification %d sent: %w", id, err)
	}

	return nil
}

func (r *notificationRepository) MarkFailed(ctx context.Context, id int64, nextAttempt time.Time, final bool, lastError string) error {
	err := r.queries.MarkNotificationFailed(ctx, db.MarkNotificationFailedParams{
		Final:         final,
		NextAttemptAt: timestamptz(nextAttempt),
		LastError:     pgtype.Text{String: lastError, Valid: lastError != ""},
		ID:            id,
	})
	if err != nil {
		return fmt.Errorf("mark notification %d failed: %w", id, err)
	}

	return nil
}
