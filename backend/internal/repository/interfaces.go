// Package repository truy cập dữ liệu trong Postgres. Đây là lớp duy nhất dùng pgx và code sinh từ sqlc.
package repository

import (
	"context"
	"time"

	"happy-home/backend/internal/models"
)

// HealthRepository kiểm tra kết nối tới database.
type HealthRepository interface {
	Ping(ctx context.Context) error
}

// RoomRepository đọc cơ sở, tiện nghi và phòng công khai. Phòng ẩn và phòng chưa có giá không được trả về.
type RoomRepository interface {
	ListBranches(ctx context.Context) ([]models.Branch, error)
	ListAmenities(ctx context.Context) ([]models.Amenity, error)
	// CountRooms đếm phòng khớp bộ lọc, mọi trang.
	CountRooms(ctx context.Context, filter models.RoomFilter) (int, error)
	// ListRooms trả một trang phòng đã sắp xếp theo filter.Sort.
	ListRooms(ctx context.Context, filter models.RoomFilter, limit, offset int) ([]models.RoomSummary, error)
	ListFeaturedRooms(ctx context.Context) ([]models.RoomSummary, error)
	// GetRoom trả về models.ErrNotFound khi không có phòng công khai với slug này.
	GetRoom(ctx context.Context, slug string) (models.RoomDetail, error)
	// FindPublicRoomID trả về models.ErrNotFound khi phòng không công khai.
	FindPublicRoomID(ctx context.Context, slug string) (int64, error)
	// ListActiveOccupancies trả các khoảng chiếm lịch đang hiệu lực giao với [since, until).
	ListActiveOccupancies(ctx context.Context, roomID int64, since, until time.Time) ([]models.Occupancy, error)
	// ListPriceRules trả các quy tắc giá của phòng và các quy tắc chung, theo thứ tự tạo.
	ListPriceRules(ctx context.Context, roomID int64) ([]models.PriceRule, error)
	// ListSettings trả các cấu hình hệ thống theo khoá.
	ListSettings(ctx context.Context) (map[string]string, error)
}

// BookingRepository lưu đơn đặt phòng. Mọi hàm chạy trong giao dịch của Transact khi được gọi từ đó.
type BookingRepository interface {
	// Transact chạy fn trong một giao dịch; fn nhận ctx mang giao dịch.
	Transact(ctx context.Context, fn func(ctx context.Context) error) error
	// LockKeys giữ khóa tư vấn đến khi giao dịch kết thúc, để đếm giới hạn gửi đơn lần lượt.
	LockKeys(ctx context.Context, keys ...string) error
	// ExpireOverdueHolds chuyển các đơn chờ duyệt quá hạn sang hết hạn và nhả chỗ của chúng.
	ExpireOverdueHolds(ctx context.Context, now time.Time) error
	// FindBookingByIdempotencyKey trả models.ErrNotFound khi chưa có đơn nào dùng khóa này.
	FindBookingByIdempotencyKey(ctx context.Context, key string) (models.Booking, error)
	// FindBookingByCodeAndPhone trả models.ErrNotFound khi mã và số điện thoại không cùng khớp một đơn.
	FindBookingByCodeAndPhone(ctx context.Context, code, phone string) (models.Booking, error)
	CountSubmissionsByIP(ctx context.Context, ipHash string, since time.Time) (int, error)
	CountSubmissionsByPhone(ctx context.Context, phone string, since time.Time) (int, error)
	CountPendingBookingsByPhone(ctx context.Context, phone string) (int, error)
	RecordSubmission(ctx context.Context, ipHash, phone string, at time.Time) error
	// InsertBooking ghi đơn, giá từng đêm, lịch sử và chỗ chiếm lịch. Trùng lịch trả models.ErrConflict.
	InsertBooking(ctx context.Context, booking models.Booking, lines []models.QuoteLine) error
}
