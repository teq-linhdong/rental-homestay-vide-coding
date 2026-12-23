package service

import (
	"fmt"
	"sort"
	"time"

	"happy-home/backend/internal/models"
)

// Khoảng ngày tối đa một lần gọi lịch, theo hợp đồng.
const availabilityMaxDays = 366

// Lịch ban đầu của trang chi tiết: từ hôm nay, 60 ngày.
const detailCalendarDays = 60

const dateLayout = "2006-01-02"

// vietnam trả về múi giờ Việt Nam (+07). Việt Nam không có giờ mùa hè từ năm 1975, nên múi giờ cố định là đủ;
// hàm thay vì biến toàn cục để không tải múi giờ từ hệ điều hành.
func vietnam() *time.Location {
	return time.FixedZone("Asia/Ho_Chi_Minh", 7*60*60)
}

// localMidnight trả về nửa đêm của ngày d (theo lịch, bỏ qua giờ của d) ở múi giờ Việt Nam.
func localMidnight(d time.Time) time.Time {
	y, m, day := d.In(vietnam()).Date()

	return time.Date(y, m, day, 0, 0, 0, 0, vietnam())
}

// windowOf trả về khoảng [start, end) theo ngày, với start là nửa đêm đầu và end là nửa đêm sau ngày cuối.
func windowOf(from, to time.Time) (start, end time.Time) {
	return localMidnight(from), localMidnight(to)
}

// validateWindow kiểm tra khoảng ngày: to phải sau from và không vượt số ngày tối đa.
func validateWindow(from, to time.Time) error {
	start, end := windowOf(from, to)
	days := int(end.Sub(start).Hours() / 24)

	if days < 1 {
		return fmt.Errorf("khoảng ngày rỗng: %w", models.ErrInvalidInput)
	}

	if days > availabilityMaxDays {
		return fmt.Errorf("khoảng ngày %d ngày, tối đa %d: %w", days, availabilityMaxDays, models.ErrInvalidInput)
	}

	return nil
}

// calendarOf tính các đêm và giờ đã kín trong [start, end) từ các khoảng chiếm lịch.
//
// Một khoảng trải qua nhiều ngày là đơn đêm: mỗi ngày nó đi qua, trừ ngày trả phòng, là một đêm.
// Mỗi giờ của khoảng (đã gồm phần đơn đêm đè sang ngày hôm sau và ngày nhận phòng) được đánh dấu kín.
func calendarOf(occupancies []models.Occupancy, start, end time.Time) models.Calendar {
	nights := make(map[string]bool)
	hours := make(map[string]map[int]bool)

	for _, occupancy := range occupancies {
		first := localMidnight(occupancy.Start)
		checkOut := localMidnight(occupancy.End)

		for day := first; day.Before(checkOut); day = day.AddDate(0, 0, 1) {
			if !day.Before(start) && day.Before(end) {
				nights[day.Format(dateLayout)] = true
			}
		}

		for hour := occupancy.Start.Truncate(time.Hour); hour.Before(occupancy.End); hour = hour.Add(time.Hour) {
			if hour.Before(start) || !hour.Before(end) {
				continue
			}

			local := hour.In(vietnam())
			key := local.Format(dateLayout)
			if hours[key] == nil {
				hours[key] = make(map[int]bool)
			}

			hours[key][local.Hour()] = true
		}
	}

	return models.Calendar{BookedNights: sortedKeys(nights), BookedHours: sortedHours(hours)}
}

func sortedKeys(set map[string]bool) []string {
	out := make([]string, 0, len(set))
	for key := range set {
		out = append(out, key)
	}

	sort.Strings(out)

	return out
}

func sortedHours(byDay map[string]map[int]bool) map[string][]int {
	out := make(map[string][]int, len(byDay))
	for day, set := range byDay {
		hours := make([]int, 0, len(set))
		for hour := range set {
			hours = append(hours, hour)
		}

		sort.Ints(hours)
		out[day] = hours
	}

	return out
}
