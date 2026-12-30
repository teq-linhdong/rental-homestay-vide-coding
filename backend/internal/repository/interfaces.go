// Package repository truy cập dữ liệu trong Postgres. Đây là lớp duy nhất dùng pgx và code sinh từ sqlc.
package repository

import (
	"context"
	"time"

	"github.com/google/uuid"

	"happy-home/backend/internal/models"
)

// AdminRepository lưu tài khoản admin và phiên đăng nhập. Phiên lưu hash của token, không lưu token.
type AdminRepository interface {
	// CreateAdmin ghi tài khoản mới và trả về id của nó.
	CreateAdmin(ctx context.Context, email, passwordHash string) (int64, error)
	// FindAccountByEmail trả models.ErrNotFound khi không có tài khoản với email này.
	FindAccountByEmail(ctx context.Context, email string) (models.AdminAccount, error)
	// RecordFailedLogin tăng số lần sai; khi đạt threshold thì khóa đến lockedUntil.
	RecordFailedLogin(ctx context.Context, adminID int64, threshold int, lockedUntil time.Time) error
	ResetFailedLogins(ctx context.Context, adminID int64) error
	CreateSession(ctx context.Context, adminID int64, tokenHash string, expiresAt time.Time) error
	// FindAdminBySession trả models.ErrNotFound khi phiên không tồn tại, đã hết hạn, hoặc tài khoản bị tắt.
	FindAdminBySession(ctx context.Context, tokenHash string, now time.Time) (models.Admin, error)
	DeleteSession(ctx context.Context, tokenHash string) error
}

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
	FindPublicRoomID(ctx context.Context, slug string) (uuid.UUID, error)
	// ListActiveOccupancies trả các khoảng chiếm lịch đang hiệu lực giao với [since, until).
	ListActiveOccupancies(ctx context.Context, roomID uuid.UUID, since, until time.Time) ([]models.Occupancy, error)
	// ListPriceRules trả các quy tắc giá của phòng và các quy tắc chung, theo thứ tự tạo.
	ListPriceRules(ctx context.Context, roomID uuid.UUID) ([]models.PriceRule, error)
	// ListSettings trả các cấu hình hệ thống theo khoá.
	ListSettings(ctx context.Context) (map[string]string, error)
	// Transact chạy fn trong một giao dịch; các hàm ghi bên trong dùng chung giao dịch đó.
	Transact(ctx context.Context, fn func(ctx context.Context) error) error
	// ListAdminBranches trả mọi cơ sở, kể cả đang ẩn.
	ListAdminBranches(ctx context.Context) ([]models.AdminBranch, error)
	// InsertBranch thêm cơ sở. Trùng slug trả models.ErrConflict.
	InsertBranch(ctx context.Context, branch models.AdminBranchInput) error
	// UpdateBranch sửa cơ sở theo slug; không có slug trả models.ErrNotFound.
	UpdateBranch(ctx context.Context, slug string, branch models.AdminBranchInput) error
	// FindBranchID trả models.ErrNotFound khi không có cơ sở với slug này.
	FindBranchID(ctx context.Context, slug string) (int64, error)
	// ListAdminRooms trả mọi phòng, kể cả đang ẩn, kèm giá chung.
	ListAdminRooms(ctx context.Context) ([]models.AdminRoom, error)
	// InsertRoom thêm phòng vào cơ sở và trả id. Trùng slug hoặc mã phòng trong cơ sở trả models.ErrConflict.
	InsertRoom(ctx context.Context, branchID int64, room models.AdminRoomInput) (uuid.UUID, error)
	// UpdateRoom sửa phòng theo slug; không có slug trả models.ErrNotFound.
	UpdateRoom(ctx context.Context, slug string, room models.AdminRoomInput) error
	// FindRoomID trả models.ErrNotFound khi không có phòng với slug này.
	FindRoomID(ctx context.Context, slug string) (uuid.UUID, error)
	// UpsertBasePrice ghi giá chung của phòng: sửa quy tắc base có sẵn, hoặc thêm mới nếu chưa có.
	UpsertBasePrice(ctx context.Context, roomID uuid.UUID, nightVND int64) error
	// GetComboPrices trả giá combo của phòng; UpsertComboPrices ghi đè giá đó.
	GetComboPrices(ctx context.Context, roomID uuid.UUID) (models.ComboPrices, error)
	UpsertComboPrices(ctx context.Context, roomID uuid.UUID, prices models.ComboPrices) error
}

// BookingRepository lưu đơn đặt phòng. Mọi hàm chạy trong giao dịch của Transact khi được gọi từ đó.
type BookingRepository interface {
	// Transact chạy fn trong một giao dịch; fn nhận ctx mang giao dịch.
	Transact(ctx context.Context, fn func(ctx context.Context) error) error
	// LockKeys giữ khóa tư vấn đến khi giao dịch kết thúc, để đếm giới hạn gửi đơn lần lượt.
	LockKeys(ctx context.Context, keys ...string) error
	// ListOverdueHolds trả các đơn chờ duyệt quá hạn giữ chỗ và khóa dòng của chúng đến hết giao dịch. Gọi trong Transact.
	ListOverdueHolds(ctx context.Context, now time.Time) ([]models.Booking, error)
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
	// InsertBooking ghi đơn, giá từng đêm, lịch sử và chỗ chiếm lịch, rồi trả id của đơn. Trùng lịch trả models.ErrConflict.
	InsertBooking(ctx context.Context, booking models.Booking, lines []models.QuoteLine) (int64, error)
	// ListSettings trả toàn bộ cấu hình, sắp theo khóa.
	ListSettings(ctx context.Context) ([]models.Setting, error)
	// UpdateSetting đổi giá trị một cấu hình; không có khóa trả models.ErrNotFound.
	UpdateSetting(ctx context.Context, key, value string) (models.Setting, error)
	// ListAffectedHourBookings trả đơn theo giờ đang giữ lịch nằm ngoài khung giờ và số giờ tối thiểu.
	ListAffectedHourBookings(ctx context.Context, open, closeHour, minHours int) ([]models.AffectedBooking, error)
	// ListAdminBookings trả một trang đơn, lọc theo cơ sở và trạng thái nếu khác rỗng, và tổng số đơn khớp.
	ListAdminBookings(ctx context.Context, branch, status string, limit, offset int) ([]models.AdminBookingItem, int, error)
	// FindAdminBookingByCode trả models.ErrNotFound khi không có đơn với mã này.
	FindAdminBookingByCode(ctx context.Context, code string) (models.AdminBooking, error)
	// UpdateBookingStatus đổi trạng thái khi đơn còn ở from; trả false nếu không khớp dòng nào.
	UpdateBookingStatus(ctx context.Context, id int64, from, to string, at time.Time) (bool, error)
	// ReleaseBookingOccupancy nhả lịch của đơn, để khoảng đó đặt được lại.
	ReleaseBookingOccupancy(ctx context.Context, bookingID int64) error
	// InsertStatusHistory ghi một lần đổi trạng thái vào lịch sử.
	InsertStatusHistory(ctx context.Context, change models.StatusChange) error
	// InsertAuditEvent ghi một dòng nhật ký thao tác của admin.
	InsertAuditEvent(ctx context.Context, event models.AuditEvent) error
	// CreateRoomBlock ghi khóa lịch. Khoảng giao đơn hoặc khóa khác trả models.ErrConflict.
	CreateRoomBlock(ctx context.Context, roomID uuid.UUID, reason string, start, end time.Time) (models.RoomBlock, error)
	// ListRoomBlocks trả khóa của phòng giao với [start, end), không trả đơn.
	ListRoomBlocks(ctx context.Context, roomID uuid.UUID, start, end time.Time) ([]models.RoomBlock, error)
	// FindCalendarBranch trả models.ErrNotFound khi cơ sở không có hoặc không hoạt động.
	FindCalendarBranch(ctx context.Context, slug string) (models.CalendarBranch, error)
	// ListCalendarRooms trả các phòng đang hoạt động của cơ sở, theo thứ tự tạo.
	ListCalendarRooms(ctx context.Context, branchID int64) ([]models.CalendarRoom, error)
	// ListCalendarOccupancies trả khoảng chiếm lịch của cơ sở giao với [start, end): đơn chờ duyệt, đơn đã xác nhận và khóa.
	ListCalendarOccupancies(ctx context.Context, branchID int64, start, end time.Time) ([]models.CalendarOccupancy, error)
	// FindRoomBlock trả models.ErrNotFound khi khóa không tồn tại hoặc đã mở.
	FindRoomBlock(ctx context.Context, id int64) (models.RoomBlock, error)
	// DeactivateRoomBlock mở khóa; không còn khóa đang hoạt động trả models.ErrNotFound.
	DeactivateRoomBlock(ctx context.Context, id int64) error
	// ListBookingStatusHistory trả lịch sử đổi trạng thái của đơn, cũ trước mới sau.
	ListBookingStatusHistory(ctx context.Context, bookingID int64) ([]models.BookingHistoryEntry, error)
	// EnqueueNotification xếp email vào hàng đợi trong giao dịch hiện tại, nên đơn và thông báo cùng commit hoặc cùng hủy.
	EnqueueNotification(ctx context.Context, notification models.Notification) error
	// ListActiveAdminEmails trả email của mọi tài khoản admin đang hoạt động.
	ListActiveAdminEmails(ctx context.Context) ([]string, error)
}

// NotificationRepository đọc và cập nhật hàng đợi email. Worker dùng; việc xếp hàng nằm trong giao dịch của đơn.
type NotificationRepository interface {
	// ClaimDue nhận tối đa batch thông báo đến hạn và đẩy hạn của chúng tới leaseUntil, tăng số lần thử.
	ClaimDue(ctx context.Context, now, leaseUntil time.Time, batch int) ([]models.Notification, error)
	// MarkSent đánh dấu đã gửi.
	MarkSent(ctx context.Context, id int64, at time.Time) error
	// MarkFailed ghi lỗi lần gửi. final=true thì không thử lại; ngược lại đặt lịch thử lúc nextAttempt.
	MarkFailed(ctx context.Context, id int64, nextAttempt time.Time, final bool, lastError string) error
}

// RoomImageRepository lưu ảnh của phòng. Database chỉ giữ khóa của ảnh trong kho lưu trữ, không giữ file.
type RoomImageRepository interface {
	// Transact chạy fn trong một giao dịch; các hàm ghi bên trong dùng chung giao dịch đó.
	Transact(ctx context.Context, fn func(ctx context.Context) error) error
	// FindRoomID trả models.ErrNotFound khi không có phòng với slug này.
	FindRoomID(ctx context.Context, slug string) (uuid.UUID, error)
	// ListRoomImages trả mọi ảnh của phòng, theo thứ tự hiển thị.
	ListRoomImages(ctx context.Context, roomID uuid.UUID) ([]models.RoomImage, error)
	// AppendRoomImage thêm ảnh xuống cuối danh sách và trả ảnh vừa lưu.
	AppendRoomImage(ctx context.Context, roomID uuid.UUID, key, alt string) (models.RoomImage, error)
	// FindRoomImageKey trả khóa lưu trữ của ảnh; ảnh không thuộc phòng này trả models.ErrNotFound.
	FindRoomImageKey(ctx context.Context, roomID uuid.UUID, imageID int64) (string, error)
	// DeleteRoomImage xóa dòng ảnh; ảnh không thuộc phòng này trả models.ErrNotFound.
	DeleteRoomImage(ctx context.Context, roomID uuid.UUID, imageID int64) error
	// UpdateRoomImageSortOrder đặt vị trí của một ảnh trong phòng.
	UpdateRoomImageSortOrder(ctx context.Context, roomID uuid.UUID, imageID int64, sortOrder int) error
}
