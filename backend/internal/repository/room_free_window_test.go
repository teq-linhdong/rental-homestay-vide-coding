package repository_test

import (
	"slices"
	"testing"
	"time"

	"happy-home/backend/internal/models"
)

// Phòng Ban Công có một khoảng kín từ 24/12 14:00 đến 26/12 12:00. Lọc theo khoảng chồng lên nó thì phòng bị loại;
// khoảng nằm hẳn ngoài thì phòng vẫn còn.
func TestListRoomsSkipsRoomsBookedInWindow(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	mustInsert(t, pool, span{start: local(2026, time.December, 24, 14), end: local(2026, time.December, 26, 12)})

	tests := map[string]struct {
		from, to time.Time
		wantFree bool
	}{
		"khoảng chồng lên đơn kín": {
			from: local(2026, time.December, 25, 14), to: local(2026, time.December, 27, 12), wantFree: false,
		},
		"khoảng nằm sau đơn kín, trả đúng giờ nhận phòng": {
			from: local(2026, time.December, 26, 12), to: local(2026, time.December, 27, 12), wantFree: true,
		},
	}

	for name, tc := range tests {
		t.Run(name, func(t *testing.T) {
			from, to := tc.from, tc.to
			filter := models.RoomFilter{Sort: "gia-tang", FreeFrom: &from, FreeTo: &to}

			got, err := rooms.ListRooms(ctx, filter, 50, 0)
			if err != nil {
				t.Fatalf("list rooms: %v", err)
			}

			count, err := rooms.CountRooms(ctx, filter)
			if err != nil {
				t.Fatalf("count rooms: %v", err)
			}

			free := slices.Contains(slugsOf(got), "phong-ban-cong")
			if free != tc.wantFree {
				t.Fatalf("phong-ban-cong còn trống = %v, want %v (đếm %d)", free, tc.wantFree, count)
			}

			if count != len(got) {
				t.Fatalf("đếm %d khác số phòng trả về %d", count, len(got))
			}
		})
	}
}
