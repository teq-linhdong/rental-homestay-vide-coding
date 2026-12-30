package models

import (
	"time"

	"github.com/google/uuid"
)

// Trạng thái đơn đặt, khớp với bookings.status.
const (
	BookingPending = "pending"
	BookingExpired = "expired"
)

// Loại đơn đặt, khớp với bookings.stay_kind.
const (
	StayNight = "night"
	StayHour  = "hour"
	// StayOvernight là combo đêm: CheckIn là ngày nhận, CheckOut là ngày hôm sau.
	StayOvernight = "overnight"
)

// Booking là một đơn đặt phòng. Với đơn theo đêm và combo đêm, CheckIn và CheckOut có giá trị; với đơn theo giờ,
// BookingDate, StartHour và Hours có giá trị. HoldExpiresAt nil nghĩa là đơn không còn chờ duyệt.
type Booking struct {
	ID             int64
	Code           string
	RoomID         uuid.UUID
	RoomName       string
	StayKind       string
	BookingDate    time.Time
	CheckIn        time.Time
	CheckOut       time.Time
	StartHour      int
	Hours          int
	StartAt        time.Time
	EndAt          time.Time
	Guests         int
	CustomerName   string
	CustomerPhone  string
	CustomerEmail  string
	Note           string
	TotalVND       int64
	Status         string
	IdempotencyKey string
	HoldExpiresAt  *time.Time
}

// BookingRequest là yêu cầu đặt phòng của khách, đã qua kiểm tra hình thức.
type BookingRequest struct {
	RoomSlug       string
	Quote          QuoteRequest
	Guests         int
	CustomerName   string
	CustomerPhone  string
	CustomerEmail  string
	Note           string
	IdempotencyKey string
}
