package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository/db"
)

type adminRepository struct {
	queries *db.Queries
}

// NewAdminRepository tạo AdminRepository từ một kết nối hoặc pool.
func NewAdminRepository(conn db.DBTX) AdminRepository {
	return &adminRepository{queries: db.New(conn)}
}

func (r *adminRepository) CreateAdmin(ctx context.Context, email, passwordHash string) (int64, error) {
	id, err := r.queries.CreateAdmin(ctx, db.CreateAdminParams{Email: email, PasswordHash: passwordHash})
	if err != nil {
		return 0, fmt.Errorf("create admin: %w", err)
	}

	return id, nil
}

func (r *adminRepository) FindAccountByEmail(ctx context.Context, email string) (models.AdminAccount, error) {
	row, err := r.queries.FindAdminByEmail(ctx, email)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.AdminAccount{}, models.ErrNotFound
	}

	if err != nil {
		return models.AdminAccount{}, fmt.Errorf("find admin by email: %w", err)
	}

	account := models.AdminAccount{
		ID:             row.ID,
		Email:          row.Email,
		PasswordHash:   row.PasswordHash,
		IsActive:       row.IsActive,
		FailedAttempts: int(row.FailedAttempts),
	}

	if row.LockedUntil.Valid {
		lockedUntil := row.LockedUntil.Time
		account.LockedUntil = &lockedUntil
	}

	return account, nil
}

func (r *adminRepository) RecordFailedLogin(ctx context.Context, adminID int64, threshold int, lockedUntil time.Time) error {
	err := r.queries.RecordFailedLogin(ctx, db.RecordFailedLoginParams{
		Threshold:   int32(threshold), //nolint:gosec // ngưỡng là hằng số nhỏ trong service
		LockedUntil: timestamptz(lockedUntil),
		ID:          adminID,
	})
	if err != nil {
		return fmt.Errorf("record failed login: %w", err)
	}

	return nil
}

func (r *adminRepository) ResetFailedLogins(ctx context.Context, adminID int64) error {
	if err := r.queries.ResetFailedLogins(ctx, adminID); err != nil {
		return fmt.Errorf("reset failed logins: %w", err)
	}

	return nil
}

func (r *adminRepository) CreateSession(ctx context.Context, adminID int64, tokenHash string, expiresAt time.Time) error {
	err := r.queries.CreateAdminSession(ctx, db.CreateAdminSessionParams{
		AdminUserID: adminID,
		TokenHash:   tokenHash,
		ExpiresAt:   timestamptz(expiresAt),
	})
	if err != nil {
		return fmt.Errorf("create admin session: %w", err)
	}

	return nil
}

func (r *adminRepository) FindAdminBySession(ctx context.Context, tokenHash string, now time.Time) (models.Admin, error) {
	row, err := r.queries.FindAdminBySessionHash(ctx, db.FindAdminBySessionHashParams{
		TokenHash: tokenHash,
		Now:       timestamptz(now),
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Admin{}, models.ErrNotFound
	}

	if err != nil {
		return models.Admin{}, fmt.Errorf("find admin by session: %w", err)
	}

	return models.Admin{ID: row.ID, Email: row.Email}, nil
}

func (r *adminRepository) DeleteSession(ctx context.Context, tokenHash string) error {
	if err := r.queries.DeleteAdminSession(ctx, tokenHash); err != nil {
		return fmt.Errorf("delete admin session: %w", err)
	}

	return nil
}

func timestamptz(t time.Time) pgtype.Timestamptz {
	return pgtype.Timestamptz{Time: t, Valid: true}
}
