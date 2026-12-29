package service

import (
	"fmt"

	"happy-home/backend/internal/models"
)

// Giờ cố định của combo (docs/design.md mục 11): combo 7h chỉ trong 10:00–21:00, combo đêm 21:00–09:00 hôm sau.
const (
	sevenHourOpen      = 10
	sevenHourClose     = 21
	overnightStartHour = 21
	overnightEndHour   = 9
)

// hourCombo là một combo theo giờ đã có giá của phòng.
type hourCombo struct {
	code  string
	hours int
	price int64
}

// hourPrice là kết quả tính giá một khoảng thuê theo giờ.
type hourPrice struct {
	total int64
	// applied là combo dùng để tính total; ComboDay khi total chạm trần bằng giá một đêm.
	applied    string
	extraHours int
	// chosen là giá theo đúng combo khách chọn cộng giờ thêm; nil khi khách không chọn combo.
	chosen *int64
}

// hourCombos trả các combo áp dụng được cho khoảng [start, start+hours).
func hourCombos(prices models.ComboPrices, start, hours int) []hourCombo {
	combos := []hourCombo{
		{models.Combo2h, 2, prices.TwoHours},
		{models.Combo4h, 4, prices.FourHours},
	}

	if start >= sevenHourOpen && start+hours <= sevenHourClose {
		combos = append(combos, hourCombo{models.Combo7h, 7, prices.SevenHours})
	}

	return combos
}

// priceCombo tính giá rẻ nhất cho khoảng thuê: một combo cộng số giờ vượt nhân giá giờ thêm, không quá ceiling.
// Combo dài hơn khoảng thuê vẫn được dùng nếu rẻ hơn. Combo khách chọn phải vừa với khoảng thuê.
func priceCombo(prices models.ComboPrices, start, hours int, chosen string, ceiling int64) (hourPrice, error) {
	var (
		best        hourPrice
		chosenPrice *int64
	)

	for i, combo := range hourCombos(prices, start, hours) {
		extra := max(0, hours-combo.hours)
		total := combo.price + int64(extra)*prices.ExtraHour

		if i == 0 || total < best.total {
			best = hourPrice{total: total, applied: combo.code, extraHours: extra}
		}

		if combo.code == chosen && hours >= combo.hours {
			chosenPrice = &total
		}
	}

	if chosen != "" && chosenPrice == nil {
		return hourPrice{}, fmt.Errorf("combo %q không áp dụng cho khoảng giờ này: %w", chosen, models.ErrInvalidInput)
	}

	best.chosen = chosenPrice

	if best.total > ceiling {
		best.total, best.applied, best.extraHours = ceiling, models.ComboDay, 0
	}

	return best, nil
}
