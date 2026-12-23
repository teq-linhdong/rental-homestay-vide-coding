package service

import (
	"context"
	"fmt"
	"time"

	"happy-home/backend/internal/models"
)

// GetRoomQuote báo giá một đơn theo đêm hoặc theo giờ. Khoảng khách chọn đã kín thì trả models.ErrConflict.
// Giá chỉ tính ở đây; phụ thu khách chưa tính vì báo giá không nhận số khách (việc 3.5 tính khi đặt).
func (s *roomService) GetRoomQuote(ctx context.Context, slug string, req models.QuoteRequest) (models.Quote, error) {
	settings, err := s.repository.ListSettings(ctx)
	if err != nil {
		return models.Quote{}, fmt.Errorf("get quote settings: %w", err)
	}

	hourly, err := hourlyRule(settings)
	if err != nil {
		return models.Quote{}, err
	}

	checkInHour, err := settingInt(settings, "check_in_hour")
	if err != nil {
		return models.Quote{}, err
	}

	checkOutHour, err := settingInt(settings, "check_out_hour")
	if err != nil {
		return models.Quote{}, err
	}

	roomID, err := s.repository.FindPublicRoomID(ctx, slug)
	if err != nil {
		return models.Quote{}, fmt.Errorf("find room: %w", err)
	}

	rules, err := s.repository.ListPriceRules(ctx, roomID)
	if err != nil {
		return models.Quote{}, fmt.Errorf("list price rules: %w", err)
	}

	switch req.Kind {
	case quoteNight:
		return s.quoteNight(ctx, roomID, rules, req, checkInHour, checkOutHour)
	case quoteHour:
		return s.quoteHour(ctx, roomID, rules, req, hourly)
	default:
		return models.Quote{}, fmt.Errorf("loại đơn %q không hợp lệ: %w", req.Kind, models.ErrInvalidInput)
	}
}

// quoteNight báo giá đơn theo đêm. Đơn chiếm từ giờ nhận phòng đến giờ trả phòng, nên đơn đêm đè lên
// giờ đơn giờ của cùng ngày sẽ bị coi là kín.
func (s *roomService) quoteNight(
	ctx context.Context, roomID int64, rules []models.PriceRule, req models.QuoteRequest,
	checkInHour, checkOutHour int,
) (models.Quote, error) {
	if err := validateWindow(req.CheckIn, req.CheckOut); err != nil {
		return models.Quote{}, err
	}

	checkIn := dayOf(req.CheckIn)
	checkOut := dayOf(req.CheckOut)

	start := localHour(checkIn, checkInHour)
	end := localHour(checkOut, checkOutHour)

	if err := s.ensureFree(ctx, roomID, start, end); err != nil {
		return models.Quote{}, err
	}

	lines, total, err := priceNights(rules, checkIn, checkOut)
	if err != nil {
		return models.Quote{}, fmt.Errorf("price nights: %w", err)
	}

	return models.Quote{Kind: quoteNight, CheckIn: checkIn, CheckOut: checkOut, Lines: lines, Total: total}, nil
}

// quoteHour báo giá đơn theo giờ trong một ngày, trong giờ mở cửa, không ít hơn số giờ tối thiểu.
func (s *roomService) quoteHour(
	ctx context.Context, roomID int64, rules []models.PriceRule, req models.QuoteRequest, hourly models.HourlyRule,
) (models.Quote, error) {
	if req.Date.IsZero() || req.Hours < hourly.MinHours ||
		req.StartHour < hourly.OpenHour || req.StartHour+req.Hours > hourly.CloseHour {
		return models.Quote{}, fmt.Errorf("khung giờ thuê không hợp lệ: %w", models.ErrInvalidInput)
	}

	day := dayOf(req.Date)

	start := localHour(day, req.StartHour)
	end := start.Add(time.Duration(req.Hours) * time.Hour)

	if err := s.ensureFree(ctx, roomID, start, end); err != nil {
		return models.Quote{}, err
	}

	total, err := priceHours(rules, day, req.Hours)
	if err != nil {
		return models.Quote{}, fmt.Errorf("price hours: %w", err)
	}

	return models.Quote{Kind: quoteHour, Date: day, StartHour: req.StartHour, Hours: req.Hours, Total: total}, nil
}

// ensureFree trả models.ErrConflict nếu có khoảng chiếm lịch nào giao với [start, end).
func (s *roomService) ensureFree(ctx context.Context, roomID int64, start, end time.Time) error {
	occupancies, err := s.repository.ListActiveOccupancies(ctx, roomID, start, end)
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
