// Package service chứa logic nghiệp vụ. Lớp này không biết HTTP và không biết database.
package service

import (
	"context"
	"time"

	"happy-home/backend/internal/models"
)

// AdminService là đăng nhập và phiên của quản trị viên.
type AdminService interface {
	// Login trả token phiên khi email và mật khẩu đúng. Sai thì trả models.ErrUnauthorized;
	// tài khoản đang bị khóa tạm thì trả models.ErrRateLimited.
	Login(ctx context.Context, email, password string) (token string, err error)
	// Logout hủy phiên ứng với token. Token không tồn tại vẫn không báo lỗi.
	Logout(ctx context.Context, token string) error
	// Authenticate trả admin đang đăng nhập, hoặc models.ErrUnauthorized khi token không hợp lệ.
	Authenticate(ctx context.Context, token string) (models.Admin, error)
	// CreateAdmin tạo tài khoản admin mới. Dùng bởi lệnh quản trị, không có endpoint công khai.
	CreateAdmin(ctx context.Context, email, password string) error
}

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
	// ListAdminBranches trả mọi cơ sở, kể cả đang ẩn.
	ListAdminBranches(ctx context.Context) ([]models.AdminBranch, error)
	// CreateAdminBranch thêm cơ sở. Trùng slug trả models.ErrConflict.
	CreateAdminBranch(ctx context.Context, branch models.AdminBranchInput) (models.AdminBranch, error)
	// UpdateAdminBranch sửa hoặc ẩn cơ sở; không có slug trả models.ErrNotFound.
	UpdateAdminBranch(ctx context.Context, slug string, branch models.AdminBranchInput) (models.AdminBranch, error)
	// ListAdminRooms trả mọi phòng, kể cả đang ẩn, kèm giá chung.
	ListAdminRooms(ctx context.Context) ([]models.AdminRoom, error)
	// CreateAdminRoom thêm phòng và giá chung. Sai quy tắc trả models.ErrInvalidInput.
	CreateAdminRoom(ctx context.Context, room models.AdminRoomInput) (models.AdminRoom, error)
	// UpdateAdminRoom sửa phòng và giá chung; không có slug trả models.ErrNotFound.
	UpdateAdminRoom(ctx context.Context, slug string, room models.AdminRoomInput) (models.AdminRoom, error)
}

// RoomImageService là nghiệp vụ ảnh của phòng trong màn quản trị.
type RoomImageService interface {
	// ListAdminRoomImages trả ảnh của phòng theo thứ tự hiển thị; không có phòng trả models.ErrNotFound.
	ListAdminRoomImages(ctx context.Context, slug string) ([]models.RoomImage, error)
	// UploadAdminRoomImage lưu ảnh và thêm xuống cuối danh sách. Sai loại hoặc quá 5 MB trả models.ErrInvalidInput.
	UploadAdminRoomImage(ctx context.Context, slug string, data []byte, alt string) (models.RoomImage, error)
	// DeleteAdminRoomImage xóa file rồi xóa dòng ảnh; ảnh không thuộc phòng trả models.ErrNotFound.
	DeleteAdminRoomImage(ctx context.Context, slug string, imageID int64) error
	// ReorderAdminRoomImages đặt lại thứ tự. imageIDs phải đủ mọi ảnh của phòng, mỗi mã đúng một lần; sai trả models.ErrInvalidInput.
	ReorderAdminRoomImages(ctx context.Context, slug string, imageIDs []int64) ([]models.RoomImage, error)
}
