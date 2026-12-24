package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// AdminLockDuration là thời gian khóa tạm sau nhiều lần đăng nhập sai.
const AdminLockDuration = 15 * time.Minute

// AdminSessionLifetime là thời gian sống của phiên đăng nhập admin. Cookie có cùng Max-Age.
const AdminSessionLifetime = 12 * time.Hour

const (
	// maxFailedLogins là số lần sai liên tiếp trước khi khóa tạm tài khoản.
	maxFailedLogins = 5
	tokenBytes      = 32
	maxPasswordLen  = 256
	maxEmailLen     = 254
)

type adminService struct {
	repository repository.AdminRepository
	clock      clock.Clock
	// dummyHash được kiểm tra khi email không tồn tại, để thời gian phản hồi không lộ email nào có tài khoản.
	dummyHash string
}

// NewAdminService tạo AdminService.
func NewAdminService(adminRepository repository.AdminRepository, clk clock.Clock) (AdminService, error) {
	dummy, err := hashPassword("không-dùng-để-đăng-nhập")
	if err != nil {
		return nil, fmt.Errorf("create dummy hash: %w", err)
	}

	return &adminService{repository: adminRepository, clock: clk, dummyHash: dummy}, nil
}

func (s *adminService) Login(ctx context.Context, email, password string) (string, error) {
	email = normalizeEmail(email)
	if err := validateCredentials(email, password); err != nil {
		return "", err
	}

	account, err := s.repository.FindAccountByEmail(ctx, email)
	if errors.Is(err, models.ErrNotFound) {
		verifyPassword(password, s.dummyHash)

		return "", models.ErrUnauthorized
	}

	if err != nil {
		return "", fmt.Errorf("find admin: %w", err)
	}

	now := s.clock.Now()

	if account.LockedUntil != nil && now.Before(*account.LockedUntil) {
		return "", models.ErrRateLimited
	}

	if !account.IsActive || !verifyPassword(password, account.PasswordHash) {
		if account.IsActive {
			if err := s.repository.RecordFailedLogin(ctx, account.ID, maxFailedLogins, now.Add(AdminLockDuration)); err != nil {
				return "", fmt.Errorf("record failed login: %w", err)
			}
		}

		return "", models.ErrUnauthorized
	}

	if err := s.repository.ResetFailedLogins(ctx, account.ID); err != nil {
		return "", fmt.Errorf("reset failed logins: %w", err)
	}

	token, err := newToken()
	if err != nil {
		return "", err
	}

	if err := s.repository.CreateSession(ctx, account.ID, hashToken(token), now.Add(AdminSessionLifetime)); err != nil {
		return "", fmt.Errorf("create session: %w", err)
	}

	return token, nil
}

func (s *adminService) Logout(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}

	if err := s.repository.DeleteSession(ctx, hashToken(token)); err != nil {
		return fmt.Errorf("delete session: %w", err)
	}

	return nil
}

func (s *adminService) Authenticate(ctx context.Context, token string) (models.Admin, error) {
	if token == "" {
		return models.Admin{}, models.ErrUnauthorized
	}

	admin, err := s.repository.FindAdminBySession(ctx, hashToken(token), s.clock.Now())
	if errors.Is(err, models.ErrNotFound) {
		return models.Admin{}, models.ErrUnauthorized
	}

	if err != nil {
		return models.Admin{}, fmt.Errorf("find session: %w", err)
	}

	return admin, nil
}

func (s *adminService) CreateAdmin(ctx context.Context, email, password string) error {
	email = normalizeEmail(email)
	if err := validateCredentials(email, password); err != nil {
		return err
	}

	hash, err := hashPassword(password)
	if err != nil {
		return err
	}

	if _, err := s.repository.CreateAdmin(ctx, email, hash); err != nil {
		return fmt.Errorf("create admin: %w", err)
	}

	return nil
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

// validateCredentials chỉ kiểm tra độ dài và rỗng. Định dạng email do hợp đồng API khai báo.
func validateCredentials(email, password string) error {
	if email == "" || len(email) > maxEmailLen {
		return fmt.Errorf("email: %w", models.ErrInvalidInput)
	}

	if password == "" || len(password) > maxPasswordLen {
		return fmt.Errorf("password: %w", models.ErrInvalidInput)
	}

	return nil
}

// newToken tạo token ngẫu nhiên. Token chỉ đưa cho trình duyệt; database chỉ lưu hash của nó.
func newToken() (string, error) {
	buf := make([]byte, tokenBytes)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("read token: %w", err)
	}

	return base64.RawURLEncoding.EncodeToString(buf), nil
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))

	return hex.EncodeToString(sum[:])
}
