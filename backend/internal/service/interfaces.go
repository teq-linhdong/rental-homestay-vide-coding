// Package service chứa logic nghiệp vụ. Lớp này không biết HTTP và không biết database.
package service

import (
	"context"
	"time"

	"happy-home/backend/internal/models"
)

// HealthService báo trạng thái hệ thống.
type HealthService interface {
	// CheckReadiness trả về models.ErrDatabaseUnavailable khi database không phản hồi.
	CheckReadiness(ctx context.Context) error
}

// RoomService là nghiệp vụ của cơ sở và phòng công khai.
type RoomService interface {
	ListBranches(ctx context.Context) ([]models.Branch, error)
	ListAmenities(ctx context.Context) ([]models.Amenity, error)
	// ListRooms trả một trang phòng. Trang vượt quá số trang thật được kẹp về trang cuối.
	ListRooms(ctx context.Context, query models.RoomQuery) (models.RoomPage, error)
	ListFeaturedRooms(ctx context.Context) ([]models.RoomSummary, error)
	// GetRoom trả models.ErrNotFound khi phòng không tồn tại hoặc đang ẩn.
	GetRoom(ctx context.Context, slug string) (models.RoomDetail, error)
	// GetRoomQuote báo giá đơn theo đêm hoặc theo giờ. Khoảng đã kín trả models.ErrConflict.
	GetRoomQuote(ctx context.Context, slug string, req models.QuoteRequest) (models.Quote, error)
	// GetRoomAvailability trả lịch kín trong [from, to), là ngày theo giờ Việt Nam.
	GetRoomAvailability(ctx context.Context, slug string, from, to time.Time) (models.Calendar, error)
}
