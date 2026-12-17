// Package repository truy cập dữ liệu trong Postgres. Đây là lớp duy nhất dùng pgx và code sinh từ sqlc.
package repository

import "context"

// HealthRepository kiểm tra kết nối tới database.
type HealthRepository interface {
	Ping(ctx context.Context) error
}
