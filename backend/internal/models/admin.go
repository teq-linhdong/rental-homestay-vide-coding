package models

import "time"

// Admin là tài khoản quản trị đang đăng nhập. Không chứa mật khẩu hay trạng thái khóa.
type Admin struct {
	ID    int64
	Email string
}

// AdminAccount là tài khoản admin kèm dữ liệu dùng để kiểm tra đăng nhập.
type AdminAccount struct {
	ID             int64
	Email          string
	PasswordHash   string
	IsActive       bool
	FailedAttempts int
	// LockedUntil là nil khi tài khoản không bị khóa.
	LockedUntil *time.Time
}
