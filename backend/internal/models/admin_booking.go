package models

import (
	"time"

	"github.com/google/uuid"
)

// AdminBooking là đơn đầy đủ dành cho admin: thông tin đơn, tên cơ sở và thời điểm tạo, cập nhật.
type AdminBooking struct {
	Booking
	BranchName string
	CreatedAt  time.Time
	UpdatedAt  time.Time
	// Lines là giá từng đêm đã chốt lúc đặt; đơn theo giờ không có dòng nào.
	Lines []QuoteLine
}

// AdminBookingItem là một dòng trong danh sách đơn của admin.
type AdminBookingItem struct {
	Booking
	CreatedAt time.Time
}

// AdminBookingPage là một trang danh sách đơn của admin.
type AdminBookingPage struct {
	Items    []AdminBookingItem
	Page     int
	PageSize int
	Total    int
}

// BookingHistoryEntry là một lần đổi trạng thái của đơn. Lần tạo đơn đầu tiên có FromStatus rỗng;
// lần do hệ thống tự đổi có AdminEmail rỗng.
type BookingHistoryEntry struct {
	FromStatus string
	ToStatus   string
	Reason     string
	AdminEmail string
	ChangedAt  time.Time
}

// StatusChange là một lần đổi trạng thái do admin thực hiện, ghi vào lịch sử và nhật ký.
type StatusChange struct {
	BookingID int64
	Code      string
	Actor     Admin
	From      string
	To        string
	Reason    string
	At        time.Time
}

// Trạng thái đơn còn lại ngoài các hằng đã có trong booking.go.
const (
	BookingConfirmed = "confirmed"
	BookingRejected  = "rejected"
	BookingCancelled = "cancelled"
	BookingCompleted = "completed"
)

// AuditEvent là một dòng nhật ký thao tác của admin. Before và After là JSON, rỗng khi không có.
type AuditEvent struct {
	AdminID  int64
	Entity   string
	EntityID string
	Action   string
	Before   []byte
	After    []byte
	At       time.Time
}

// RoomBlock là khoảng phòng bị admin khóa, không gắn với đơn nào. Khoảng là [StartAt, EndAt).
type RoomBlock struct {
	ID      int64
	RoomID  uuid.UUID
	Reason  string
	StartAt time.Time
	EndAt   time.Time
}

// Setting là một dòng trong bảng settings: cấu hình toàn hệ thống.
type Setting struct {
	Key         string
	Value       string
	Description string
	UpdatedAt   time.Time
}

// AffectedBooking là đơn đang giữ lịch nằm ngoài cấu hình mới; chỉ dùng để cảnh báo admin.
type AffectedBooking struct {
	Code     string
	RoomName string
	Status   string
}
