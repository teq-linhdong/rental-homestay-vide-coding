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
