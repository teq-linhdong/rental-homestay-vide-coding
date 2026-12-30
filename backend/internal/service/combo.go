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

// hourCombos trả các combo phòng có bán và áp dụng được cho khoảng [start, start+hours).
func hourCombos(prices models.ComboPrices, start, hours int) []hourCombo {
	all := []hourCombo{
		{models.Combo2h, 2, prices.TwoHours},
		{models.Combo3h, 3, prices.ThreeHours},
		{models.Combo4h, 4, prices.FourHours},
		{models.Combo6h, 6, prices.SixHours},
	}

	if start >= sevenHourOpen && start+hours <= sevenHourClose {
		all = append(all, hourCombo{models.Combo7h, 7, prices.SevenHours})
	}

	sold := make([]hourCombo, 0, len(all))
	for _, combo := range all {
		if combo.price > 0 {
			sold = append(sold, combo)
		}
	}

	return sold
}

// unsoldCombo cho biết code là một combo theo giờ có thật mà phòng không bán.
func unsoldCombo(prices models.ComboPrices, code string) bool {
	price, known := map[string]int64{
		models.Combo2h: prices.TwoHours, models.Combo3h: prices.ThreeHours, models.Combo4h: prices.FourHours,
		models.Combo6h: prices.SixHours, models.Combo7h: prices.SevenHours,
	}[code]

	return known && price == 0
}

// priceCombo tính giá rẻ nhất cho khoảng thuê: một combo cộng số giờ vượt nhân giá giờ thêm, không quá ceiling.
// Combo dài hơn khoảng thuê vẫn được dùng nếu rẻ hơn, nên thuê ngắn hơn gói nhỏ nhất thì trả giá gói đó.
// Combo khách chọn phải vừa với khoảng thuê; phòng không bán combo đó thì bỏ qua lựa chọn.
func priceCombo(prices models.ComboPrices, start, hours int, chosen string, ceiling int64) (hourPrice, error) {
	var (
		best        hourPrice
		chosenPrice *int64
	)

	combos := hourCombos(prices, start, hours)
	if len(combos) == 0 {
		return hourPrice{}, fmt.Errorf("phòng không bán combo cho khoảng giờ này: %w", models.ErrInvalidInput)
	}

	for i, combo := range combos {
		extra := max(0, hours-combo.hours)
		total := combo.price + int64(extra)*prices.ExtraHour

		if i == 0 || total < best.total {
			best = hourPrice{total: total, applied: combo.code, extraHours: extra}
		}

		if combo.code == chosen && hours >= combo.hours {
			chosenPrice = &total
		}
	}

	if chosen != "" && chosenPrice == nil && !unsoldCombo(prices, chosen) {
		return hourPrice{}, fmt.Errorf("combo %q không áp dụng cho khoảng giờ này: %w", chosen, models.ErrInvalidInput)
	}

	best.chosen = chosenPrice

	if best.total > ceiling {
		best.total, best.applied, best.extraHours = ceiling, models.ComboDay, 0
	}

	return best, nil
}
