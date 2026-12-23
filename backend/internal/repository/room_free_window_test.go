package repository_test

import (
	"slices"
	"testing"
	"time"

	"happy-home/backend/internal/models"
)

// Phòng Ban Công có một khoảng kín từ 24/12 14:00 đến 26/12 12:00. Phòng kín vẫn được liệt kê, được đánh dấu Booked
// và xếp sau mọi phòng còn trống; CountRooms theo khoảng chỉ đếm phòng còn trống.
func TestListRoomsFlagsBookedRoomsAndSortsThemLast(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	mustInsert(t, pool, span{start: local(2026, time.December, 24, 14), end: local(2026, time.December, 26, 12)})

	tests := map[string]struct {
		from, to   time.Time
		wantBooked bool
	}{
		"khoảng chồng lên đơn kín": {
			from: local(2026, time.December, 25, 14), to: local(2026, time.December, 27, 12), wantBooked: true,
		},
		"khoảng nằm sau đơn kín, trả đúng giờ nhận phòng": {
			from: local(2026, time.December, 26, 12), to: local(2026, time.December, 27, 12), wantBooked: false,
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

			idx := slices.Index(slugsOf(got), "phong-ban-cong")
			if idx < 0 {
				t.Fatalf("phong-ban-cong không có trong danh sách, phải được liệt kê kể cả khi kín")
			}

			if got[idx].Booked != tc.wantBooked {
				t.Fatalf("phong-ban-cong Booked = %v, want %v", got[idx].Booked, tc.wantBooked)
			}

			available := 0
			for _, room := range got {
				if !room.Booked {
					available++
				}
			}

			count, err := rooms.CountRooms(ctx, filter)
			if err != nil {
				t.Fatalf("count rooms: %v", err)
			}

			if count != available {
				t.Fatalf("đếm phòng còn trống %d, khác số phòng còn trống trong danh sách %d", count, available)
			}

			seenBooked := false
			for _, room := range got {
				if room.Booked {
					seenBooked = true
				} else if seenBooked {
					t.Fatalf("phòng %s còn trống nằm sau phòng kín", room.Slug)
				}
			}
		})
	}
}
