package service

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"

	"happy-home/backend/internal/models"
)

// AdminCalendar trả lịch của cơ sở: mọi phòng đang hoạt động, kèm đơn còn giữ lịch và khóa trong khoảng ngày.
func (s *bookingService) AdminCalendar(
	ctx context.Context, branchSlug string, from, to time.Time,
) (models.AdminCalendar, error) {
	if err := validateWindow(from, to); err != nil {
		return models.AdminCalendar{}, err
	}

	branch, err := s.bookings.FindCalendarBranch(ctx, branchSlug)
	if err != nil {
		return models.AdminCalendar{}, fmt.Errorf("find branch: %w", err)
	}

	rooms, err := s.bookings.ListCalendarRooms(ctx, branch.ID)
	if err != nil {
		return models.AdminCalendar{}, fmt.Errorf("list calendar rooms: %w", err)
	}

	start, end := windowOf(from, to)

	occupancies, err := s.bookings.ListCalendarOccupancies(ctx, branch.ID, start, end)
	if err != nil {
		return models.AdminCalendar{}, fmt.Errorf("list calendar occupancies: %w", err)
	}

	lanes := make([]models.CalendarRoomLane, 0, len(rooms))
	laneOf := make(map[uuid.UUID]int, len(rooms))

	for _, room := range rooms {
		laneOf[room.ID] = len(lanes)
		lanes = append(lanes, models.CalendarRoomLane{Slug: room.Slug, Name: room.Name, Items: []models.CalendarOccupancy{}})
	}

	for _, occupancy := range occupancies {
		i, ok := laneOf[occupancy.RoomID]
		if !ok {
			continue
		}

		lanes[i].Items = append(lanes[i].Items, occupancy)
	}

	return models.AdminCalendar{From: from, To: to, Branch: branch, Rooms: lanes}, nil
}
