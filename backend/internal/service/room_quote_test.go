package service_test

import (
	"errors"
	"testing"
	"time"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// quoteSettings trả cấu hình giờ mặc định của hệ thống, giống dữ liệu seed.
func quoteSettings() map[string]string {
	return map[string]string{
		"hourly_open_hour": "8", "hourly_close_hour": "22", "hourly_min_hours": "2",
		"check_in_hour": "14", "check_out_hour": "12",
	}
}

func quoteRooms(occupancy ...models.Occupancy) *fakeRooms {
	return &fakeRooms{
		settings:  quoteSettings(),
		occupancy: occupancy,
		rules: []models.PriceRule{
			{Kind: "base", NightVND: 1100000},
		},
	}
}

func TestGetRoomQuoteNightSumsNightsAndRejectsBookedRange(t *testing.T) {
	t.Parallel()

	ctx := t.Context()
	checkIn := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)
	checkOut := time.Date(2026, 12, 26, 0, 0, 0, 0, time.UTC)

	quote, err := service.NewRoomService(quoteRooms(), testClock()).
		GetRoomQuote(ctx, "phong-ban-cong", models.QuoteRequest{Kind: "night", CheckIn: checkIn, CheckOut: checkOut})
	if err != nil {
		t.Fatalf("GetRoomQuote() error = %v", err)
	}

	if quote.Total != 2200000 || len(quote.Lines) != 2 {
		t.Errorf("quote = tổng %d, %d đêm; want 2200000, 2 đêm", quote.Total, len(quote.Lines))
	}

	// Khách khác ở từ 14:00 ngày 24 đến 12:00 ngày 25 (giờ Việt Nam), đè lên đêm khách đang chọn.
	ictZone := time.FixedZone("ICT", 7*60*60)
	bookedStart := time.Date(2026, 12, 24, 14, 0, 0, 0, ictZone)
	bookedEnd := time.Date(2026, 12, 25, 12, 0, 0, 0, ictZone)
	_, err = service.NewRoomService(quoteRooms(models.Occupancy{Start: bookedStart, End: bookedEnd}), testClock()).
		GetRoomQuote(ctx, "phong-ban-cong", models.QuoteRequest{Kind: "night", CheckIn: checkIn, CheckOut: checkOut})
	if !errors.Is(err, models.ErrConflict) {
		t.Errorf("khoảng đã kín: error = %v, want models.ErrConflict", err)
	}
}

func TestGetRoomQuoteHourValidatesWindowAndPrices(t *testing.T) {
	t.Parallel()

	day := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)

	tests := map[string]struct {
		req     models.QuoteRequest
		invalid bool
		want    int64
	}{
		"đúng tối thiểu 2 giờ":      {models.QuoteRequest{Kind: "hour", Date: day, StartHour: 9, Hours: 2}, false, 390000},
		"dưới số giờ tối thiểu":     {models.QuoteRequest{Kind: "hour", Date: day, StartHour: 9, Hours: 1}, true, 0},
		"bắt đầu trước giờ mở cửa":  {models.QuoteRequest{Kind: "hour", Date: day, StartHour: 7, Hours: 2}, true, 0},
		"kết thúc sau giờ đóng cửa": {models.QuoteRequest{Kind: "hour", Date: day, StartHour: 21, Hours: 2}, true, 0},
		"thiếu ngày":                {models.QuoteRequest{Kind: "hour", StartHour: 9, Hours: 2}, true, 0},
		"thiếu giờ bắt đầu (-1)":    {models.QuoteRequest{Kind: "hour", Date: day, StartHour: -1, Hours: 2}, true, 0},
		"loại đơn không hợp lệ":     {models.QuoteRequest{Kind: "week", Date: day}, true, 0},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			quote, err := service.NewRoomService(quoteRooms(), testClock()).
				GetRoomQuote(t.Context(), "phong-ban-cong", test.req)
			if test.invalid {
				if !errors.Is(err, models.ErrInvalidInput) {
					t.Errorf("error = %v, want models.ErrInvalidInput", err)
				}

				return
			}

			if err != nil {
				t.Fatalf("GetRoomQuote() error = %v", err)
			}

			if quote.Total != test.want {
				t.Errorf("tổng = %d, want %d", quote.Total, test.want)
			}
		})
	}
}

func TestGetRoomQuoteNightRejectsEmptyOrInvertedRange(t *testing.T) {
	t.Parallel()

	day := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)

	_, err := service.NewRoomService(quoteRooms(), testClock()).
		GetRoomQuote(t.Context(), "phong-ban-cong", models.QuoteRequest{Kind: "night", CheckIn: day, CheckOut: day})
	if !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("khoảng rỗng: error = %v, want models.ErrInvalidInput", err)
	}
}

func TestGetRoomQuoteOvernightIsCappedByTheDayPriceAndBlocksOverlap(t *testing.T) {
	t.Parallel()

	day := time.Date(2026, 12, 24, 0, 0, 0, 0, time.UTC)
	req := models.QuoteRequest{Kind: "overnight", Date: day}

	quote, err := service.NewRoomService(quoteRooms(), testClock()).GetRoomQuote(t.Context(), "phong-ban-cong", req)
	if err != nil || quote.Total != 810000 {
		t.Fatalf("GetRoomQuote() = %d, %v; want 810000", quote.Total, err)
	}

	cheap := quoteRooms()
	cheap.rules = []models.PriceRule{{Kind: "base", NightVND: 450000}}

	quote, err = service.NewRoomService(cheap, testClock()).GetRoomQuote(t.Context(), "phong-ban-cong", req)
	if err != nil || quote.Total != 450000 {
		t.Errorf("giá ngày thấp hơn: GetRoomQuote() = %d, %v; want 450000", quote.Total, err)
	}

	// Khách khác thuê 08:00–10:00 sáng hôm sau, đè lên giờ cuối của combo đêm (đến 09:00).
	ictZone := time.FixedZone("ICT", 7*60*60)
	booked := models.Occupancy{
		Start: time.Date(2026, 12, 25, 8, 0, 0, 0, ictZone), End: time.Date(2026, 12, 25, 10, 0, 0, 0, ictZone),
	}

	_, err = service.NewRoomService(quoteRooms(booked), testClock()).GetRoomQuote(t.Context(), "phong-ban-cong", req)
	if !errors.Is(err, models.ErrConflict) {
		t.Errorf("đã kín sáng hôm sau: error = %v, want models.ErrConflict", err)
	}
}

// testClock là 16:00 ngày 23/12/2026 giờ Việt Nam.
func TestGetRoomQuoteRejectsStaysThatAlreadyStarted(t *testing.T) {
	t.Parallel()

	day := func(d int) time.Time { return time.Date(2026, 12, d, 0, 0, 0, 0, time.UTC) }

	tests := map[string]struct {
		req  models.QuoteRequest
		past bool
	}{
		"theo ngày, nhận hôm qua":      {models.QuoteRequest{Kind: "night", CheckIn: day(22), CheckOut: day(24)}, true},
		"theo ngày, nhận hôm nay":      {models.QuoteRequest{Kind: "night", CheckIn: day(23), CheckOut: day(24)}, false},
		"theo giờ, hôm qua":            {models.QuoteRequest{Kind: "hour", Date: day(22), StartHour: 18, Hours: 2}, true},
		"theo giờ, đúng giờ đang chạy": {models.QuoteRequest{Kind: "hour", Date: day(23), StartHour: 16, Hours: 2}, true},
		"theo giờ, giờ kế tiếp":        {models.QuoteRequest{Kind: "hour", Date: day(23), StartHour: 17, Hours: 2}, false},
		"combo đêm hôm qua":            {models.QuoteRequest{Kind: "overnight", Date: day(22)}, true},
		"combo đêm nay trước 21h":      {models.QuoteRequest{Kind: "overnight", Date: day(23)}, false},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			_, err := service.NewRoomService(quoteRooms(), testClock()).GetRoomQuote(t.Context(), "phong-ban-cong", test.req)
			if test.past && !errors.Is(err, models.ErrInvalidInput) {
				t.Errorf("error = %v, want models.ErrInvalidInput", err)
			}
			if !test.past && err != nil {
				t.Errorf("error = %v, want nil", err)
			}
		})
	}
}
