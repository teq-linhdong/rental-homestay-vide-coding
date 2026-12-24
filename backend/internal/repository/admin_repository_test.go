package repository_test

import (
	"errors"
	"testing"
	"time"

	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"

	"happy-home/backend/internal/database"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/migrations"
)

// adminFixture mở Postgres thật, áp dụng mọi migration, rồi trả về kho quản trị.
func adminFixture(t *testing.T) repository.AdminRepository {
	t.Helper()

	ctx := t.Context()

	container, err := postgres.Run(ctx, "postgres:18-alpine", postgres.BasicWaitStrategies())
	testcontainers.CleanupContainer(t, container)

	if err != nil {
		t.Fatalf("start postgres: %v", err)
	}

	url, err := container.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		t.Fatalf("connection string: %v", err)
	}

	pool, err := database.Open(ctx, url)
	if err != nil {
		t.Fatalf("open database: %v", err)
	}

	t.Cleanup(pool.Close)

	if _, err := database.Migrate(ctx, pool, migrations.FS); err != nil {
		t.Fatalf("migrate: %v", err)
	}

	return repository.NewAdminRepository(pool)
}

func TestFindAccountByEmailReturnsNotFoundForUnknownEmail(t *testing.T) {
	t.Parallel()

	repo := adminFixture(t)

	_, err := repo.FindAccountByEmail(t.Context(), "khong-co@example.com")
	if !errors.Is(err, models.ErrNotFound) {
		t.Fatalf("FindAccountByEmail() error = %v, want ErrNotFound", err)
	}
}

func TestFailedLoginsLockAccountOnlyAtThreshold(t *testing.T) {
	t.Parallel()

	ctx := t.Context()
	repo := adminFixture(t)

	id, err := repo.CreateAdmin(ctx, "admin@example.com", "hash")
	if err != nil {
		t.Fatalf("CreateAdmin() error = %v", err)
	}

	lockedUntil := time.Date(2027, 1, 24, 9, 15, 0, 0, time.UTC)

	if err := repo.RecordFailedLogin(ctx, id, 2, lockedUntil); err != nil {
		t.Fatalf("first RecordFailedLogin() error = %v", err)
	}

	account, err := repo.FindAccountByEmail(ctx, "admin@example.com")
	if err != nil {
		t.Fatalf("FindAccountByEmail() error = %v", err)
	}

	if account.FailedAttempts != 1 || account.LockedUntil != nil {
		t.Fatalf("after 1 failure: attempts=%d lockedUntil=%v, want 1 and nil", account.FailedAttempts, account.LockedUntil)
	}

	if err := repo.RecordFailedLogin(ctx, id, 2, lockedUntil); err != nil {
		t.Fatalf("second RecordFailedLogin() error = %v", err)
	}

	account, err = repo.FindAccountByEmail(ctx, "admin@example.com")
	if err != nil {
		t.Fatalf("FindAccountByEmail() error = %v", err)
	}

	if account.LockedUntil == nil || !account.LockedUntil.Equal(lockedUntil) {
		t.Fatalf("after threshold: lockedUntil = %v, want %v", account.LockedUntil, lockedUntil)
	}

	if err := repo.ResetFailedLogins(ctx, id); err != nil {
		t.Fatalf("ResetFailedLogins() error = %v", err)
	}

	account, err = repo.FindAccountByEmail(ctx, "admin@example.com")
	if err != nil {
		t.Fatalf("FindAccountByEmail() error = %v", err)
	}

	if account.FailedAttempts != 0 || account.LockedUntil != nil {
		t.Fatalf("after reset: attempts=%d lockedUntil=%v, want 0 and nil", account.FailedAttempts, account.LockedUntil)
	}
}

func TestSessionIsFoundUntilExpiryAndDisappearsAfterLogout(t *testing.T) {
	t.Parallel()

	ctx := t.Context()
	repo := adminFixture(t)

	id, err := repo.CreateAdmin(ctx, "admin@example.com", "hash")
	if err != nil {
		t.Fatalf("CreateAdmin() error = %v", err)
	}

	expiresAt := time.Date(2027, 1, 24, 21, 0, 0, 0, time.UTC)
	if err := repo.CreateSession(ctx, id, "hash-cua-token", expiresAt); err != nil {
		t.Fatalf("CreateSession() error = %v", err)
	}

	beforeExpiry := expiresAt.Add(-time.Second)
	if _, err := repo.FindAdminBySession(ctx, "hash-cua-token", beforeExpiry); err != nil {
		t.Fatalf("FindAdminBySession() before expiry error = %v", err)
	}

	if _, err := repo.FindAdminBySession(ctx, "hash-cua-token", expiresAt); !errors.Is(err, models.ErrNotFound) {
		t.Fatalf("FindAdminBySession() at expiry error = %v, want ErrNotFound", err)
	}

	if err := repo.DeleteSession(ctx, "hash-cua-token"); err != nil {
		t.Fatalf("DeleteSession() error = %v", err)
	}

	if _, err := repo.FindAdminBySession(ctx, "hash-cua-token", beforeExpiry); !errors.Is(err, models.ErrNotFound) {
		t.Fatalf("FindAdminBySession() after logout error = %v, want ErrNotFound", err)
	}
}
