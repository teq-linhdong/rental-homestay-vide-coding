package models

import (
	"time"

	"github.com/google/uuid"
)

// CalendarBranch là cơ sở trong lịch quản trị.
type CalendarBranch struct {
	ID   int64
	Slug string
	Name string
}

// CalendarRoom là phòng đang hoạt động của cơ sở.
type CalendarRoom struct {
	ID   uuid.UUID
	Slug string
	Name string
}

// CalendarOccupancy là một khoảng chiếm lịch: đơn chờ duyệt, đơn đã xác nhận hoặc khóa của admin.
// Với khóa, BookingCode và BookingStatus rỗng. Khoảng là [StartAt, EndAt).
type CalendarOccupancy struct {
	ID            int64
	RoomID        uuid.UUID
	Kind          string
	BookingCode   string
	BookingStatus string
	BlockReason   string
	StartAt       time.Time
	EndAt         time.Time
}

// CalendarRoomLane là một hàng của lịch: một phòng và các khoảng chiếm lịch của phòng trong khoảng xem.
type CalendarRoomLane struct {
	Slug  string
	Name  string
	Items []CalendarOccupancy
}

// AdminCalendar là lịch của một cơ sở. From và To là ngày (To không gồm).
type AdminCalendar struct {
	From   time.Time
	To     time.Time
	Branch CalendarBranch
	Rooms  []CalendarRoomLane
}
