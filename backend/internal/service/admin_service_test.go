package service_test

import (
	"context"
	"errors"
	"strings"
	"sync"
	"testing"
	"time"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// memoryAdmins là kho tài khoản và phiên trong bộ nhớ, đủ để kiểm tra luật đăng nhập.
type memoryAdmins struct {
	mu       sync.Mutex
	nextID   int64
	accounts map[string]*models.AdminAccount
	sessions map[string]memorySession
}

type memorySession struct {
	adminID   int64
	expiresAt time.Time
}

func newMemoryAdmins() *memoryAdmins {
	return &memoryAdmins{accounts: map[string]*models.AdminAccount{}, sessions: map[string]memorySession{}}
}

func (m *memoryAdmins) CreateAdmin(_ context.Context, email, passwordHash string) (int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.nextID++
	m.accounts[email] = &models.AdminAccount{ID: m.nextID, Email: email, PasswordHash: passwordHash, IsActive: true}

	return m.nextID, nil
}

func (m *memoryAdmins) FindAccountByEmail(_ context.Context, email string) (models.AdminAccount, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	account, ok := m.accounts[email]
	if !ok {
		return models.AdminAccount{}, models.ErrNotFound
	}

	return *account, nil
}

func (m *memoryAdmins) accountByID(id int64) *models.AdminAccount {
	for _, account := range m.accounts {
		if account.ID == id {
			return account
		}
	}

	return nil
}

func (m *memoryAdmins) RecordFailedLogin(_ context.Context, adminID int64, threshold int, lockedUntil time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	account := m.accountByID(adminID)
	account.FailedAttempts++

	if account.FailedAttempts >= threshold {
		account.LockedUntil = &lockedUntil
	}

	return nil
}

func (m *memoryAdmins) ResetFailedLogins(_ context.Context, adminID int64) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	account := m.accountByID(adminID)
	account.FailedAttempts = 0
	account.LockedUntil = nil

	return nil
}

func (m *memoryAdmins) CreateSession(_ context.Context, adminID int64, tokenHash string, expiresAt time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.sessions[tokenHash] = memorySession{adminID: adminID, expiresAt: expiresAt}

	return nil
}

func (m *memoryAdmins) FindAdminBySession(_ context.Context, tokenHash string, now time.Time) (models.Admin, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	session, ok := m.sessions[tokenHash]
	if !ok || !session.expiresAt.After(now) {
		return models.Admin{}, models.ErrNotFound
	}

	account := m.accountByID(session.adminID)
	if !account.IsActive {
		return models.Admin{}, models.ErrNotFound
	}

	return models.Admin{ID: account.ID, Email: account.Email}, nil
}

func (m *memoryAdmins) DeleteSession(_ context.Context, tokenHash string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	delete(m.sessions, tokenHash)

	return nil
}

// deactivate tắt tài khoản, như khi admin bị vô hiệu hóa.
func (m *memoryAdmins) deactivate(email string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.accounts[email].IsActive = false
}

func newAdminFixture(t *testing.T) (service.AdminService, *memoryAdmins, *clock.Fixed) {
	t.Helper()

	repo := newMemoryAdmins()
	clk := clock.NewFixed(time.Date(2027, 1, 24, 9, 0, 0, 0, time.UTC))

	svc, err := service.NewAdminService(repo, clk)
	if err != nil {
		t.Fatalf("NewAdminService() error = %v", err)
	}

	if err := svc.CreateAdmin(t.Context(), "admin@example.com", "mat-khau-dung"); err != nil {
		t.Fatalf("CreateAdmin() error = %v", err)
	}

	return svc, repo, clk
}

func TestLoginWithCorrectPasswordReturnsSessionThatAuthenticates(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	token, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if err != nil {
		t.Fatalf("Login() error = %v", err)
	}

	admin, err := svc.Authenticate(t.Context(), token)
	if err != nil {
		t.Fatalf("Authenticate() error = %v", err)
	}

	if admin.Email != "admin@example.com" {
		t.Fatalf("admin email = %q, want admin@example.com", admin.Email)
	}
}

func TestLoginIgnoresEmailCaseAndSurroundingSpaces(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	if _, err := svc.Login(t.Context(), "  ADMIN@Example.com ", "mat-khau-dung"); err != nil {
		t.Fatalf("Login() with different email case error = %v", err)
	}
}

func TestLoginRejectsWrongPasswordAndUnknownEmail(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		email, password string
	}{
		"sai mật khẩu": {email: "admin@example.com", password: "sai"},
		//nolint:gosec // mật khẩu giả trong test, không phải thông tin thật
		"email không tồn tại": {email: "ai-do@example.com", password: "mat-khau-dung"},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			svc, _, _ := newAdminFixture(t)

			_, err := svc.Login(t.Context(), test.email, test.password)
			if !errors.Is(err, models.ErrUnauthorized) {
				t.Fatalf("Login() error = %v, want ErrUnauthorized", err)
			}
		})
	}
}

func TestLockedAccountRefusesEvenCorrectPasswordUntilLockExpires(t *testing.T) {
	t.Parallel()

	svc, _, clk := newAdminFixture(t)

	for range 5 {
		if _, err := svc.Login(t.Context(), "admin@example.com", "sai"); !errors.Is(err, models.ErrUnauthorized) {
			t.Fatalf("wrong password error = %v, want ErrUnauthorized", err)
		}
	}

	if _, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung"); !errors.Is(err, models.ErrRateLimited) {
		t.Fatalf("login while locked error = %v, want ErrRateLimited", err)
	}

	clk.Advance(service.AdminLockDuration + time.Second)

	if _, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung"); err != nil {
		t.Fatalf("login after lock expired error = %v", err)
	}
}

func TestSuccessfulLoginClearsFailedAttempts(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	for range 4 {
		_, _ = svc.Login(t.Context(), "admin@example.com", "sai")
	}

	if _, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung"); err != nil {
		t.Fatalf("correct login error = %v", err)
	}

	for range 4 {
		_, _ = svc.Login(t.Context(), "admin@example.com", "sai")
	}

	if _, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung"); err != nil {
		t.Fatalf("login after reset error = %v, want the count to start again from zero", err)
	}
}

func TestDeactivatedAccountCannotLogin(t *testing.T) {
	t.Parallel()

	svc, repo, _ := newAdminFixture(t)
	repo.deactivate("admin@example.com")

	_, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if !errors.Is(err, models.ErrUnauthorized) {
		t.Fatalf("Login() error = %v, want ErrUnauthorized", err)
	}
}

func TestSessionExpiresAfterLifetime(t *testing.T) {
	t.Parallel()

	svc, _, clk := newAdminFixture(t)

	token, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if err != nil {
		t.Fatalf("Login() error = %v", err)
	}

	clk.Advance(service.AdminSessionLifetime - time.Minute)

	if _, err := svc.Authenticate(t.Context(), token); err != nil {
		t.Fatalf("Authenticate() before expiry error = %v", err)
	}

	clk.Advance(2 * time.Minute)

	if _, err := svc.Authenticate(t.Context(), token); !errors.Is(err, models.ErrUnauthorized) {
		t.Fatalf("Authenticate() after expiry error = %v, want ErrUnauthorized", err)
	}
}

func TestLogoutEndsSessionAndAcceptsUnknownToken(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	token, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if err != nil {
		t.Fatalf("Login() error = %v", err)
	}

	if err := svc.Logout(t.Context(), token); err != nil {
		t.Fatalf("Logout() error = %v", err)
	}

	if _, err := svc.Authenticate(t.Context(), token); !errors.Is(err, models.ErrUnauthorized) {
		t.Fatalf("Authenticate() after logout error = %v, want ErrUnauthorized", err)
	}

	if err := svc.Logout(t.Context(), "token-khong-ton-tai"); err != nil {
		t.Fatalf("Logout() of unknown token error = %v, want nil", err)
	}
}

func TestAuthenticateRejectsEmptyAndUnknownToken(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	for _, token := range []string{"", "token-gia"} {
		if _, err := svc.Authenticate(t.Context(), token); !errors.Is(err, models.ErrUnauthorized) {
			t.Fatalf("Authenticate(%q) error = %v, want ErrUnauthorized", token, err)
		}
	}
}

func TestLoginRejectsInvalidInput(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	tests := map[string]struct {
		email, password string
	}{
		//nolint:gosec // mật khẩu giả trong test, không phải thông tin thật
		"email rỗng":       {email: "  ", password: "mat-khau-dung"},
		"mật khẩu rỗng":    {email: "admin@example.com", password: ""},
		"mật khẩu quá dài": {email: "admin@example.com", password: strings.Repeat("a", 257)},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			_, err := svc.Login(t.Context(), test.email, test.password)
			if !errors.Is(err, models.ErrInvalidInput) {
				t.Fatalf("Login() error = %v, want ErrInvalidInput", err)
			}
		})
	}
}

func TestTokensAreUniquePerLogin(t *testing.T) {
	t.Parallel()

	svc, _, _ := newAdminFixture(t)

	first, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if err != nil {
		t.Fatalf("first Login() error = %v", err)
	}

	second, err := svc.Login(t.Context(), "admin@example.com", "mat-khau-dung")
	if err != nil {
		t.Fatalf("second Login() error = %v", err)
	}

	if first == second {
		t.Fatal("two logins returned the same session token")
	}
}
