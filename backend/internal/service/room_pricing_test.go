package service

import (
	"slices"
	"testing"
	"time"

	"happy-home/backend/internal/models"
)

func ptrTime(y int, m time.Month, d int) *time.Time {
	t := time.Date(y, m, d, 0, 0, 0, 0, time.UTC)

	return &t
}

func ptrInt(v int64) *int64 { return &v }

// Quy tắc mẫu giống dữ liệu seed của phòng Ban Công.
func baseRule(room bool) models.PriceRule {
	return models.PriceRule{
		RoomSpecific: room, Kind: "base", NightVND: 450000,
		HourFirstVND: ptrInt(160000), HourNextVND: ptrInt(64000),
	}
}

func weekendRule(room bool) models.PriceRule {
	return models.PriceRule{
		RoomSpecific: room, Kind: "weekend", Weekdays: []int{5, 6, 7}, NightVND: 520000, Priority: 1,
	}
}

func TestPriceRulesPickTheWinningRule(t *testing.T) {
	t.Parallel()

	friday := time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC)
	tuesday := time.Date(2026, 12, 22, 0, 0, 0, 0, time.UTC)

	tests := map[string]struct {
		rules []models.PriceRule
		day   time.Time
		want  int64
	}{
		"thứ 2 chỉ có base":                      {[]models.PriceRule{baseRule(true), weekendRule(true)}, tuesday, 450000},
		"thứ 6 ưu tiên quy tắc cuối tuần":        {[]models.PriceRule{baseRule(true), weekendRule(true)}, friday, 520000},
		"priority cao hơn thắng dù ít cụ thể":    {[]models.PriceRule{baseRule(true), {Kind: "peak", NightVND: 900000, Priority: 5}}, friday, 900000},
		"cùng priority, phòng riêng thắng chung": {[]models.PriceRule{baseRule(false), baseRule(true)}, tuesday, 450000},
		"ngày cụ thể thắng thứ trong tuần": {
			[]models.PriceRule{weekendRule(false), {Kind: "holiday", DateFrom: ptrTime(2026, 12, 25), DateTo: ptrTime(2026, 12, 25), NightVND: 1000000, Priority: 1}},
			friday, 1000000,
		},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			rule, err := nightRuleFor(test.rules, test.day)
			if err != nil {
				t.Fatalf("nightRuleFor() error = %v", err)
			}

			if rule.NightVND != test.want {
				t.Errorf("giá đêm = %d, want %d", rule.NightVND, test.want)
			}
		})
	}
}

func TestPriceNightsSumsEachNight(t *testing.T) {
	t.Parallel()

	// Thứ 5 đến thứ 7: đêm thứ 5 (450000), đêm thứ 6 (520000); trả phòng thứ 7 không tính đêm.
	rules := []models.PriceRule{baseRule(true), weekendRule(true)}
	checkIn := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)
	checkOut := time.Date(2026, 12, 26, 0, 0, 0, 0, time.UTC)

	lines, total, err := priceNights(rules, checkIn, checkOut)
	if err != nil {
		t.Fatalf("priceNights() error = %v", err)
	}

	if len(lines) != 2 || total != 970000 {
		t.Fatalf("priceNights() = %d đêm, tổng %d; want 2 đêm, tổng 970000", len(lines), total)
	}
}

func TestPriceHoursUsesBaseHourPricesAndCapsAtNight(t *testing.T) {
	t.Parallel()

	// Thứ 6 có giá đêm 520000 nhưng không có giá giờ: giá giờ lấy từ base.
	friday := time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC)
	rules := []models.PriceRule{baseRule(true), weekendRule(true)}

	got, err := priceHours(rules, friday, 3)
	if err != nil || got != 288000 {
		t.Fatalf("priceHours(3 giờ) = %d, %v; want 288000", got, err)
	}

	// 12 giờ: 160000 + 11*64000 = 864000, vượt giá một đêm 520000 nên bị chặn.
	capped, err := priceHours(rules, friday, 12)
	if err != nil || capped != 520000 {
		t.Fatalf("priceHours(12 giờ) = %d, %v; want 520000", capped, err)
	}
}

func TestIsoWeekdayStartsMonday(t *testing.T) {
	t.Parallel()

	want := map[time.Weekday]int{time.Monday: 1, time.Friday: 5, time.Saturday: 6, time.Sunday: 7}
	for weekday, iso := range want {
		day := time.Date(2026, 12, 21, 0, 0, 0, 0, time.UTC)
		for day.Weekday() != weekday {
			day = day.AddDate(0, 0, 1)
		}

		if got := isoWeekday(day); got != iso {
			t.Errorf("isoWeekday(%v) = %d, want %d", weekday, got, iso)
		}
	}

	if !slices.Contains(weekendRule(false).Weekdays, 7) {
		t.Error("quy tắc cuối tuần phải gồm Chủ nhật (7)")
	}
}
