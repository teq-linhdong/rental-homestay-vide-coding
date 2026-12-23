package service

import (
	"errors"
	"slices"
	"testing"
	"time"

	"happy-home/backend/internal/models"
)

func at(day, hour int) time.Time {
	return time.Date(2026, 12, day, hour, 0, 0, 0, vietnam())
}

func TestCalendarOfNightStayCoversNightsAndSpillHours(t *testing.T) {
	t.Parallel()

	// Khách ở đêm 24 và 25, nhận 14:00 ngày 24, trả 12:00 ngày 26.
	occupancy := models.Occupancy{Start: at(24, 14), End: at(26, 12)}
	got := calendarOf([]models.Occupancy{occupancy}, at(24, 0), at(27, 0))

	if want := []string{"2026-12-24", "2026-12-25"}; !slices.Equal(got.BookedNights, want) {
		t.Errorf("BookedNights = %v, want %v", got.BookedNights, want)
	}

	if want := []int{14, 15, 16, 17, 18, 19, 20, 21, 22, 23}; !slices.Equal(got.BookedHours["2026-12-24"], want) {
		t.Errorf("giờ ngày 24 = %v, want từ 14 đến 23", got.BookedHours["2026-12-24"])
	}

	if len(got.BookedHours["2026-12-25"]) != 24 {
		t.Errorf("giờ ngày 25 = %d giờ, want cả 24 giờ", len(got.BookedHours["2026-12-25"]))
	}

	if want := []int{0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}; !slices.Equal(got.BookedHours["2026-12-26"], want) {
		t.Errorf("giờ ngày 26 = %v, want từ 0 đến 11 (đơn đêm đè sang)", got.BookedHours["2026-12-26"])
	}
}

func TestCalendarOfHourlyBookingBlocksOnlyItsHours(t *testing.T) {
	t.Parallel()

	got := calendarOf([]models.Occupancy{{Start: at(24, 10), End: at(24, 12)}}, at(24, 0), at(25, 0))

	if len(got.BookedNights) != 0 {
		t.Errorf("BookedNights = %v, want rỗng với đơn giờ", got.BookedNights)
	}

	if want := []int{10, 11}; !slices.Equal(got.BookedHours["2026-12-24"], want) {
		t.Errorf("giờ = %v, want %v", got.BookedHours["2026-12-24"], want)
	}
}

func TestCalendarOfHourRightAfterCheckOutIsFree(t *testing.T) {
	t.Parallel()

	// Đơn đêm trả phòng 12:00 ngày 26; đơn giờ liền sau từ 12:00 đến 14:00 không bị coi là đè lên đêm.
	night := models.Occupancy{Start: at(24, 14), End: at(26, 12)}
	hourly := models.Occupancy{Start: at(26, 12), End: at(26, 14)}

	got := calendarOf([]models.Occupancy{night, hourly}, at(26, 0), at(27, 0))

	if want := []int{0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13}; !slices.Equal(got.BookedHours["2026-12-26"], want) {
		t.Errorf("giờ ngày 26 = %v, want từ 0 đến 13", got.BookedHours["2026-12-26"])
	}
}

func TestCalendarOfCrossesMonthAndYear(t *testing.T) {
	t.Parallel()

	stay := models.Occupancy{
		Start: time.Date(2026, 12, 31, 14, 0, 0, 0, vietnam()),
		End:   time.Date(2027, 1, 2, 12, 0, 0, 0, vietnam()),
	}

	got := calendarOf([]models.Occupancy{stay}, time.Date(2026, 12, 31, 0, 0, 0, 0, vietnam()), time.Date(2027, 1, 3, 0, 0, 0, 0, vietnam()))

	if want := []string{"2026-12-31", "2027-01-01"}; !slices.Equal(got.BookedNights, want) {
		t.Errorf("BookedNights qua năm = %v, want %v", got.BookedNights, want)
	}
}

func TestCalendarOfClipsToWindow(t *testing.T) {
	t.Parallel()

	// Khoảng xem chỉ có ngày 25: chỉ đêm 25 và các giờ của ngày 25 được trả về.
	stay := models.Occupancy{Start: at(24, 14), End: at(26, 12)}
	got := calendarOf([]models.Occupancy{stay}, at(25, 0), at(26, 0))

	if want := []string{"2026-12-25"}; !slices.Equal(got.BookedNights, want) {
		t.Errorf("BookedNights = %v, want %v", got.BookedNights, want)
	}

	if _, ok := got.BookedHours["2026-12-24"]; ok {
		t.Error("giờ của ngày 24 nằm ngoài khoảng xem vẫn được trả về")
	}
}

func TestValidateWindow(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		from, to time.Time
		invalid  bool
	}{
		"một ngày":      {at(24, 0), at(25, 0), false},
		"đúng 366 ngày": {at(24, 0), at(24, 0).AddDate(0, 0, 366), false},
		"to bằng from":  {at(24, 0), at(24, 0), true},
		"to trước from": {at(25, 0), at(24, 0), true},
		"367 ngày":      {at(24, 0), at(24, 0).AddDate(0, 0, 367), true},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			err := validateWindow(test.from, test.to)
			if test.invalid != errors.Is(err, models.ErrInvalidInput) {
				t.Errorf("validateWindow() error = %v, invalid = %t", err, test.invalid)
			}
		})
	}
}
