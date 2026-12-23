package repository_test

import (
	"slices"
	"testing"

	"happy-home/backend/internal/models"
)

func TestListPriceRulesReturnsRoomRulesWithWeekdays(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)

	var roomID int64
	if err := pool.QueryRow(t.Context(), "SELECT id FROM rooms WHERE slug = 'phong-ban-cong'").Scan(&roomID); err != nil {
		t.Fatalf("room id: %v", err)
	}

	rules, err := rooms.ListPriceRules(t.Context(), roomID)
	if err != nil {
		t.Fatalf("ListPriceRules() error = %v", err)
	}

	if len(rules) != 2 {
		t.Fatalf("ListPriceRules() = %d quy tắc, want 2 (base và cuối tuần)", len(rules))
	}

	// Thứ tự theo id, nhưng test không dựa vào thứ tự chèn: tìm quy tắc theo loại.
	var base, weekend models.PriceRule
	for _, rule := range rules {
		switch rule.Kind {
		case "base":
			base = rule
		case "weekend":
			weekend = rule
		}
	}

	if base.Kind != "base" || base.Weekdays != nil || base.NightVND != 450000 || base.HourFirstVND == nil || *base.HourFirstVND != 160000 {
		t.Errorf("quy tắc base = %+v", base)
	}

	if weekend.Kind != "weekend" || !slices.Equal(weekend.Weekdays, []int{5, 6, 7}) || weekend.HourFirstVND != nil {
		t.Errorf("quy tắc cuối tuần = %+v, want thứ 6 đến Chủ nhật và không có giá giờ", weekend)
	}

	if !base.RoomSpecific || !weekend.RoomSpecific {
		t.Error("quy tắc của phòng phải có RoomSpecific")
	}
}
