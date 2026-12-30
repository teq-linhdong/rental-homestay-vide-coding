package service

import (
	"errors"
	"testing"

	"happy-home/backend/internal/models"
)

func samplePrices() models.ComboPrices {
	return models.ComboPrices{TwoHours: 390000, FourHours: 510000, SevenHours: 760000, Overnight: 810000, ExtraHour: 80000}
}

func TestPriceComboPicksCheapestCover(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		start, hours int
		chosen       string
		want         int64
		applied      string
		extra        int
	}{
		"2 giờ":                             {14, 2, models.Combo2h, 390000, models.Combo2h, 0},
		"3 giờ là combo 2h cộng 1 giờ":      {14, 3, models.Combo2h, 470000, models.Combo2h, 1},
		"4 giờ chọn 2h được áp combo 4h":    {14, 4, models.Combo2h, 510000, models.Combo4h, 0},
		"5 giờ là combo 4h cộng 1 giờ":      {14, 5, "", 590000, models.Combo4h, 1},
		"7 giờ chọn 7h rẻ hơn khi cộng giờ": {10, 7, models.Combo7h, 750000, models.Combo4h, 3},
		"9 giờ trong khung 7h":              {10, 9, "", 910000, models.Combo4h, 5},
		"14 giờ chạm trần một đêm":          {8, 14, "", 1100000, models.ComboDay, 0},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			got, err := priceCombo(samplePrices(), test.start, test.hours, test.chosen, 1100000)
			if err != nil {
				t.Fatalf("priceCombo() error = %v", err)
			}

			if got.total != test.want || got.applied != test.applied || got.extraHours != test.extra {
				t.Errorf("priceCombo() = %d %s +%d, want %d %s +%d",
					got.total, got.applied, got.extraHours, test.want, test.applied, test.extra)
			}
		})
	}
}

// Combo 7h chỉ rẻ nhất khi đặt giá thấp; ngoài khung 10:00–21:00 thì không được áp.
func TestPriceComboAppliesSevenHoursOnlyInsideItsWindow(t *testing.T) {
	t.Parallel()

	prices := samplePrices()
	prices.SevenHours = 700000

	for name, test := range map[string]struct {
		start int
		want  int64
	}{
		"bắt đầu 10h, kết thúc 17h": {10, 700000},
		"bắt đầu 14h, kết thúc 21h": {14, 700000},
		"bắt đầu 9h, trước khung":   {9, 750000},
		"bắt đầu 15h, quá 21h":      {15, 750000},
	} {
		got, err := priceCombo(prices, test.start, 7, "", 1100000)
		if err != nil || got.total != test.want {
			t.Errorf("%s: priceCombo() = %d, %v; want %d", name, got.total, err, test.want)
		}
	}
}

func TestPriceComboRejectsChosenComboThatDoesNotFit(t *testing.T) {
	t.Parallel()

	for name, test := range map[string]struct {
		start, hours int
		chosen       string
	}{
		"ít giờ hơn combo":       {14, 3, models.Combo4h},
		"7h ngoài khung giờ":     {8, 7, models.Combo7h},
		"mã combo không tồn tại": {14, 4, "9h"},
	} {
		_, err := priceCombo(samplePrices(), test.start, test.hours, test.chosen, 1100000)
		if !errors.Is(err, models.ErrInvalidInput) {
			t.Errorf("%s: error = %v, want models.ErrInvalidInput", name, err)
		}
	}
}

// Phòng chỉ bán 3h và 6h (Kove Living): thuê ngắn hơn trả giá 3h, chọn gói phòng không bán thì bỏ qua.
func TestPriceComboUsesOnlyTheCombosTheRoomSells(t *testing.T) {
	t.Parallel()

	prices := models.ComboPrices{ThreeHours: 610000, SixHours: 870000, ExtraHour: 90000}

	for name, test := range map[string]struct {
		hours   int
		chosen  string
		want    int64
		applied string
		priced  bool
	}{
		"2 giờ tính giá 3h":          {2, models.Combo2h, 610000, models.Combo3h, false},
		"4 giờ là 3h cộng 1 giờ":     {4, "", 700000, models.Combo3h, false},
		"6 giờ chọn 3h được áp 6h":   {6, models.Combo3h, 870000, models.Combo6h, true},
		"7 giờ là 6h cộng 1 giờ":     {7, "", 960000, models.Combo6h, false},
		"chọn gói phòng không bán 7": {7, models.Combo7h, 960000, models.Combo6h, false},
	} {
		got, err := priceCombo(prices, 10, test.hours, test.chosen, 1600000)
		if err != nil {
			t.Fatalf("%s: priceCombo() error = %v", name, err)
		}

		if got.total != test.want || got.applied != test.applied || (got.chosen != nil) != test.priced {
			t.Errorf("%s: priceCombo() = %d %s chosen=%v, want %d %s priced=%v",
				name, got.total, got.applied, got.chosen, test.want, test.applied, test.priced)
		}
	}
}

func TestPriceComboRejectsRoomWithoutHourlyCombos(t *testing.T) {
	t.Parallel()

	_, err := priceCombo(models.ComboPrices{Overnight: 920000}, 10, 3, "", 1600000)
	if !errors.Is(err, models.ErrInvalidInput) {
		t.Fatalf("priceCombo() error = %v, want ErrInvalidInput", err)
	}
}
