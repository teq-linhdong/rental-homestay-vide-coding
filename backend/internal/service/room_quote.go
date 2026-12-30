package service

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// stayQuote là giá của một đơn cùng khoảng thời gian nó chiếm lịch, [StartAt, EndAt).
type stayQuote struct {
	RoomID  uuid.UUID
	StartAt time.Time
	EndAt   time.Time
	Quote   models.Quote
}

// GetRoomQuote báo giá một đơn theo ngày, combo theo giờ hoặc combo đêm. Khoảng khách chọn đã kín thì trả models.ErrConflict.
// Giá chỉ tính ở đây; phụ thu khách chưa tính vì báo giá không nhận số khách (việc 3.5 tính khi đặt).
func (s *roomService) GetRoomQuote(ctx context.Context, slug string, req models.QuoteRequest) (models.Quote, error) {
	if err := ensureNotStarted(req, s.clock.Now()); err != nil {
		return models.Quote{}, err
	}

	stay, err := priceStay(ctx, s.repository, slug, req)
	if err != nil {
		return models.Quote{}, err
	}

	return stay.Quote, nil
}

// ensureNotStarted trả models.ErrInvalidInput nếu khách chọn thời gian đã qua theo giờ Việt Nam: ngày nhận trước
// hôm nay, hoặc giờ bắt đầu (đơn giờ, combo đêm) không còn ở phía trước. Chỉ áp cho khách; quản trị được ghi lùi.
func ensureNotStarted(req models.QuoteRequest, now time.Time) error {
	var started bool

	switch req.Kind {
	case models.StayNight:
		started = localHour(dayOf(req.CheckIn), 0).Before(localHour(now.In(vietnam()), 0))
	case models.StayHour:
		started = !localHour(dayOf(req.Date), req.StartHour).After(now)
	case models.StayOvernight:
		started = !localHour(dayOf(req.Date), overnightStartHour).After(now)
	}

	if started {
		return fmt.Errorf("thời gian khách chọn đã qua: %w", models.ErrInvalidInput)
	}

	return nil
}

// priceStay báo giá một đơn cho phòng công khai slug, và kiểm tra khoảng đơn không trùng lịch.
// Đơn đặt phòng dùng chung hàm này để giá và lịch khớp với báo giá mà khách đã thấy.
func priceStay(ctx context.Context, rooms repository.RoomRepository, slug string, req models.QuoteRequest) (stayQuote, error) {
	settings, err := rooms.ListSettings(ctx)
	if err != nil {
		return stayQuote{}, fmt.Errorf("get quote settings: %w", err)
	}

	hourly, err := hourlyRule(settings)
	if err != nil {
		return stayQuote{}, err
	}

	checkInHour, err := settingInt(settings, "check_in_hour")
	if err != nil {
		return stayQuote{}, err
	}

	checkOutHour, err := settingInt(settings, "check_out_hour")
	if err != nil {
		return stayQuote{}, err
	}

	roomID, err := rooms.FindPublicRoomID(ctx, slug)
	if err != nil {
		return stayQuote{}, fmt.Errorf("find room: %w", err)
	}

	rules, err := rooms.ListPriceRules(ctx, roomID)
	if err != nil {
		return stayQuote{}, fmt.Errorf("list price rules: %w", err)
	}

	switch req.Kind {
	case models.StayNight:
		return priceNightStay(ctx, rooms, roomID, rules, req, checkInHour, checkOutHour)
	case models.StayHour:
		return priceHourStay(ctx, rooms, roomID, rules, req, hourly)
	case models.StayOvernight:
		return priceOvernightStay(ctx, rooms, roomID, rules, req)
	default:
		return stayQuote{}, fmt.Errorf("loại đơn %q không hợp lệ: %w", req.Kind, models.ErrInvalidInput)
	}
}

// priceNightStay báo giá đơn theo đêm. Đơn chiếm từ giờ nhận phòng đến giờ trả phòng, nên đơn đêm đè lên
// giờ đơn giờ của cùng ngày sẽ bị coi là kín.
func priceNightStay(
	ctx context.Context, rooms repository.RoomRepository, roomID uuid.UUID, rules []models.PriceRule,
	req models.QuoteRequest, checkInHour, checkOutHour int,
) (stayQuote, error) {
	if err := validateWindow(req.CheckIn, req.CheckOut); err != nil {
		return stayQuote{}, err
	}

	checkIn := dayOf(req.CheckIn)
	checkOut := dayOf(req.CheckOut)

	start := localHour(checkIn, checkInHour)
	end := localHour(checkOut, checkOutHour)

	if err := ensureFree(ctx, rooms, roomID, start, end); err != nil {
		return stayQuote{}, err
	}

	lines, total, err := priceNights(rules, checkIn, checkOut)
	if err != nil {
		return stayQuote{}, fmt.Errorf("price nights: %w", err)
	}

	return stayQuote{
		RoomID:  roomID,
		StartAt: start,
		EndAt:   end,
		Quote:   models.Quote{Kind: models.StayNight, CheckIn: checkIn, CheckOut: checkOut, Lines: lines, Total: total},
	}, nil
}

// priceHourStay báo giá đơn theo giờ trong một ngày, trong giờ mở cửa, không ít hơn số giờ tối thiểu.
func priceHourStay(
	ctx context.Context, rooms repository.RoomRepository, roomID uuid.UUID, rules []models.PriceRule,
	req models.QuoteRequest, hourly models.HourlyRule,
) (stayQuote, error) {
	if err := validateHourStay(req, hourly); err != nil {
		return stayQuote{}, err
	}

	day := dayOf(req.Date)

	start := localHour(day, req.StartHour)
	end := start.Add(time.Duration(req.Hours) * time.Hour)

	if err := ensureFree(ctx, rooms, roomID, start, end); err != nil {
		return stayQuote{}, err
	}

	nightRule, err := nightRuleFor(rules, day)
	if err != nil {
		return stayQuote{}, fmt.Errorf("price hours: %w", err)
	}

	prices, err := rooms.GetComboPrices(ctx, roomID)
	if err != nil {
		return stayQuote{}, fmt.Errorf("get combo prices: %w", err)
	}

	price, err := priceCombo(prices, req.StartHour, req.Hours, req.Combo, nightRule.NightVND)
	if err != nil {
		return stayQuote{}, err
	}

	return stayQuote{
		RoomID:  roomID,
		StartAt: start,
		EndAt:   end,
		Quote: models.Quote{
			Kind: models.StayHour, Date: day, StartHour: req.StartHour, Hours: req.Hours, Total: price.total,
			AppliedCombo: price.applied, ExtraHours: price.extraHours, ChosenPrice: price.chosen,
		},
	}, nil
}

// priceOvernightStay báo giá combo đêm của ngày req.Date, không vượt giá một đêm của ngày đó.
func priceOvernightStay(
	ctx context.Context, rooms repository.RoomRepository, roomID uuid.UUID, rules []models.PriceRule, req models.QuoteRequest,
) (stayQuote, error) {
	day, start, end, err := overnightWindow(req)
	if err != nil {
		return stayQuote{}, err
	}

	if err := ensureFree(ctx, rooms, roomID, start, end); err != nil {
		return stayQuote{}, err
	}

	prices, err := rooms.GetComboPrices(ctx, roomID)
	if err != nil {
		return stayQuote{}, fmt.Errorf("get combo prices: %w", err)
	}

	nightRule, err := nightRuleFor(rules, day)
	if err != nil {
		return stayQuote{}, fmt.Errorf("price overnight: %w", err)
	}

	if prices.Overnight == 0 {
		return stayQuote{}, fmt.Errorf("phòng không bán combo đêm: %w", models.ErrInvalidInput)
	}

	total := min(prices.Overnight, nightRule.NightVND)

	return stayQuote{
		RoomID:  roomID,
		StartAt: start,
		EndAt:   end,
		Quote: models.Quote{
			Kind: models.StayOvernight, Date: day, CheckIn: day, CheckOut: day.AddDate(0, 0, 1),
			Lines: []models.QuoteLine{{StayDate: day, Amount: total}}, Total: total,
		},
	}, nil
}

// overnightWindow trả ngày và khoảng chiếm lịch của combo đêm.
func overnightWindow(req models.QuoteRequest) (day, start, end time.Time, err error) {
	if req.Date.IsZero() {
		return time.Time{}, time.Time{}, time.Time{}, fmt.Errorf("thiếu ngày của combo đêm: %w", models.ErrInvalidInput)
	}

	day = dayOf(req.Date)

	return day, localHour(day, overnightStartHour), localHour(day.AddDate(0, 0, 1), overnightEndHour), nil
}

// validateHourStay kiểm tra khung giờ thuê nằm trong giờ mở cửa và không ít hơn số giờ tối thiểu.
func validateHourStay(req models.QuoteRequest, hourly models.HourlyRule) error {
	if req.Date.IsZero() || req.Hours < hourly.MinHours ||
		req.StartHour < hourly.OpenHour || req.StartHour+req.Hours > hourly.CloseHour {
		return fmt.Errorf("khung giờ thuê không hợp lệ: %w", models.ErrInvalidInput)
	}

	return nil
}

// stayWindow trả khoảng [start, end) mà đơn chiếm lịch, sau khi kiểm tra đơn hợp lệ.
// Dùng cho lọc danh sách, để khoảng lọc khớp với khoảng mà priceStay kiểm tra khi báo giá.
func stayWindow(
	ctx context.Context, rooms repository.RoomRepository, req models.QuoteRequest,
) (start, end time.Time, err error) {
	settings, err := rooms.ListSettings(ctx)
	if err != nil {
		return time.Time{}, time.Time{}, fmt.Errorf("get quote settings: %w", err)
	}

	switch req.Kind {
	case models.StayNight:
		checkInHour, err := settingInt(settings, "check_in_hour")
		if err != nil {
			return time.Time{}, time.Time{}, err
		}

		checkOutHour, err := settingInt(settings, "check_out_hour")
		if err != nil {
			return time.Time{}, time.Time{}, err
		}

		if err := validateWindow(req.CheckIn, req.CheckOut); err != nil {
			return time.Time{}, time.Time{}, err
		}

		return localHour(dayOf(req.CheckIn), checkInHour), localHour(dayOf(req.CheckOut), checkOutHour), nil
	case models.StayHour:
		hourly, err := hourlyRule(settings)
		if err != nil {
			return time.Time{}, time.Time{}, err
		}

		if err := validateHourStay(req, hourly); err != nil {
			return time.Time{}, time.Time{}, err
		}

		start := localHour(dayOf(req.Date), req.StartHour)

		return start, start.Add(time.Duration(req.Hours) * time.Hour), nil
	case models.StayOvernight:
		_, start, end, err := overnightWindow(req)

		return start, end, err
	default:
		return time.Time{}, time.Time{}, fmt.Errorf("loại đơn %q không hợp lệ: %w", req.Kind, models.ErrInvalidInput)
	}
}

// ensureFree trả models.ErrConflict nếu có khoảng chiếm lịch nào giao với [start, end).
func ensureFree(ctx context.Context, rooms repository.RoomRepository, roomID uuid.UUID, start, end time.Time) error {
	occupancies, err := rooms.ListActiveOccupancies(ctx, roomID, start, end)
	if err != nil {
		return fmt.Errorf("check occupancies: %w", err)
	}

	if len(occupancies) > 0 {
		return fmt.Errorf("khoảng khách chọn đã kín: %w", models.ErrConflict)
	}

	return nil
}

// localHour trả thời điểm lúc hour giờ của ngày day, theo giờ Việt Nam.
func localHour(day time.Time, hour int) time.Time {
	y, m, d := day.Date()

	return time.Date(y, m, d, hour, 0, 0, 0, vietnam())
}
