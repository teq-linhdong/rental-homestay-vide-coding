package service

import (
	"fmt"
	"slices"
	"time"

	"happy-home/backend/internal/models"
)

// Loại đơn báo giá, khớp với tham số kieu của hợp đồng.
const (
	quoteNight = "night"
	quoteHour  = "hour"
)

// isoWeekday trả thứ theo ISO: thứ 2 là 1, Chủ nhật là 7, khớp với price_rules.weekdays.
func isoWeekday(day time.Time) int {
	return (int(day.Weekday())+6)%7 + 1
}

// dayOf trả ngày của t dưới dạng nửa đêm UTC, để so sánh ngày mà không lệch múi giờ.
func dayOf(t time.Time) time.Time {
	y, m, d := t.Date()

	return time.Date(y, m, d, 0, 0, 0, 0, time.UTC)
}

// covers cho biết quy tắc có áp dụng cho ngày day không.
func covers(rule models.PriceRule, day time.Time) bool {
	if rule.Weekdays != nil && !slices.Contains(rule.Weekdays, isoWeekday(day)) {
		return false
	}

	if rule.DateFrom != nil && day.Before(dayOf(*rule.DateFrom)) {
		return false
	}

	if rule.DateTo != nil && day.After(dayOf(*rule.DateTo)) {
		return false
	}

	return true
}

// dateBounded cho biết quy tắc có giới hạn ngày cụ thể hay không.
func dateBounded(rule models.PriceRule) bool {
	return rule.DateFrom != nil || rule.DateTo != nil
}

// beats cho biết quy tắc a có thắng quy tắc b khi cả hai cùng áp dụng cho một ngày.
// Thứ tự: priority cao hơn; quy tắc riêng của phòng; khoảng ngày cụ thể; quy tắc có giới hạn thứ.
// Khi vẫn bằng nhau, quy tắc đến trước (id nhỏ hơn) thắng, vì danh sách đọc theo id.
func beats(a, b models.PriceRule) bool {
	if a.Priority != b.Priority {
		return a.Priority > b.Priority
	}

	if a.RoomSpecific != b.RoomSpecific {
		return a.RoomSpecific
	}

	if dateBounded(a) != dateBounded(b) {
		return dateBounded(a)
	}

	return a.Weekdays != nil && b.Weekdays == nil
}

// pickRule chọn quy tắc thắng trong các quy tắc áp dụng cho ngày day và thoả usable.
func pickRule(rules []models.PriceRule, day time.Time, usable func(models.PriceRule) bool) (models.PriceRule, bool) {
	var best models.PriceRule

	found := false

	for _, rule := range rules {
		if !covers(rule, day) || !usable(rule) {
			continue
		}

		if !found || beats(rule, best) {
			best = rule
			found = true
		}
	}

	return best, found
}

func hasHourPrices(rule models.PriceRule) bool {
	return rule.HourFirstVND != nil && rule.HourNextVND != nil
}

// nightRuleFor chọn quy tắc giá đêm của một ngày. Quy tắc base luôn có nên không bao giờ thiếu.
func nightRuleFor(rules []models.PriceRule, day time.Time) (models.PriceRule, error) {
	rule, ok := pickRule(rules, day, func(models.PriceRule) bool { return true })
	if !ok {
		return models.PriceRule{}, fmt.Errorf("no price rule covers %s", day.Format(dateLayout))
	}

	return rule, nil
}

// priceNights tính giá từng đêm trong [checkIn, checkOut) theo quy tắc giá đêm của từng ngày.
func priceNights(rules []models.PriceRule, checkIn, checkOut time.Time) ([]models.QuoteLine, int64, error) {
	var (
		lines []models.QuoteLine
		total int64
	)

	for day := checkIn; day.Before(checkOut); day = day.AddDate(0, 0, 1) {
		rule, err := nightRuleFor(rules, day)
		if err != nil {
			return nil, 0, err
		}

		lines = append(lines, models.QuoteLine{StayDate: day, Amount: rule.NightVND})
		total += rule.NightVND
	}

	return lines, total, nil
}

// priceHours tính giá một đơn theo giờ: giờ đầu, rồi giờ tiếp theo. Tổng không vượt giá một đêm của ngày đó.
// Quy tắc theo giờ là quy tắc thắng trong số các quy tắc có giá giờ, nên một quy tắc chỉ có giá đêm sẽ được bỏ qua.
func priceHours(rules []models.PriceRule, day time.Time, hours int) (int64, error) {
	hourRule, ok := pickRule(rules, day, hasHourPrices)
	if !ok {
		return 0, fmt.Errorf("no hourly price rule covers %s", day.Format(dateLayout))
	}

	nightRule, err := nightRuleFor(rules, day)
	if err != nil {
		return 0, err
	}

	total := *hourRule.HourFirstVND + int64(hours-1)**hourRule.HourNextVND
	if total > nightRule.NightVND {
		total = nightRule.NightVND
	}

	return total, nil
}
