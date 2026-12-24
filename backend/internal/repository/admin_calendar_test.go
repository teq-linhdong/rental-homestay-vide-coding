package repository_test

import (
	"errors"
	"testing"

	"happy-home/backend/internal/models"
)

// TestAdminCalendarShowsBookingsAndBlocks: lịch cơ sở có đơn giữ lịch và khóa, phòng không có gì vẫn có dòng.
func TestAdminCalendarShowsBookingsAndBlocks(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	booking := createPendingBooking(t, svc, "key-cal-0001", "0900000301", utcDay(2027, 12, 1), utcDay(2027, 12, 3))

	if _, err := svc.CreateRoomBlock(t.Context(), admin, "phong-ban-cong",
		models.QuoteRequest{Kind: models.StayNight, CheckIn: utcDay(2027, 12, 5), CheckOut: utcDay(2027, 12, 6)},
		"Sửa điều hòa"); err != nil {
		t.Fatalf("CreateRoomBlock() error = %v", err)
	}

	calendar, err := svc.AdminCalendar(t.Context(), "ho-tay", utcDay(2027, 11, 30), utcDay(2027, 12, 10))
	if err != nil {
		t.Fatalf("AdminCalendar() error = %v", err)
	}

	if calendar.Branch.Slug != "ho-tay" {
		t.Fatalf("cơ sở = %q, want ho-tay", calendar.Branch.Slug)
	}

	var banCong *models.CalendarRoomLane
	for i := range calendar.Rooms {
		if calendar.Rooms[i].Slug == "phong-ban-cong" {
			banCong = &calendar.Rooms[i]
		} else if len(calendar.Rooms[i].Items) != 0 {
			t.Errorf("phòng %s có %d khoảng, want 0", calendar.Rooms[i].Slug, len(calendar.Rooms[i].Items))
		}
	}

	if banCong == nil || len(banCong.Items) != 2 {
		t.Fatalf("phong-ban-cong = %+v, want 2 khoảng (đơn và khóa)", banCong)
	}

	first, second := banCong.Items[0], banCong.Items[1]
	if first.Kind != "booking" || first.BookingCode != booking.Code || first.BookingStatus != "pending" {
		t.Errorf("khoảng đơn = %+v, want booking pending %s", first, booking.Code)
	}

	if second.Kind != "block" || second.BlockReason != "Sửa điều hòa" || second.BookingCode != "" {
		t.Errorf("khoảng khóa = %+v, want block với lý do", second)
	}

	if _, err := svc.AdminCalendar(t.Context(), "khong-co", utcDay(2027, 11, 30), utcDay(2027, 12, 10)); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("cơ sở không có: error = %v, want models.ErrNotFound", err)
	}
}
