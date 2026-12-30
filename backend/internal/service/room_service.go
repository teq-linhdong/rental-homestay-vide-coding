package service

import (
	"context"
	"fmt"
	"strconv"
	"time"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// roomsPerPage là số phòng mỗi trang, do API quyết định.
const roomsPerPage = 8

// Khoảng giá một đêm theo hợp đồng: duoi-500 là dưới 500.000, 500-800 là từ 500.000 đến 800.000, tren-800 là trên 800.000.
const (
	priceBoundary500 int64 = 500000
	priceBoundary800 int64 = 800000
)

// Sắp xếp theo hợp đồng. Bỏ trống thì dùng gia-tang.
const (
	sortPriceAsc  = "gia-tang"
	sortPriceDesc = "gia-giam"
	sortLargest   = "rong-nhat"
)

// Tên cấu hình trong bảng settings.
const (
	settingHourlyOpen     = "hourly_open_hour"
	settingHourlyClose    = "hourly_close_hour"
	settingHourlyMinHours = "hourly_min_hours"
	settingCheckInHour    = "check_in_hour"
	settingCheckOutHour   = "check_out_hour"
)

type roomService struct {
	repository repository.RoomRepository
	clock      clock.Clock
}

// NewRoomService tạo RoomService. Đồng hồ dùng để tính lịch ban đầu của trang chi tiết.
func NewRoomService(roomRepository repository.RoomRepository, appClock clock.Clock) RoomService {
	return &roomService{repository: roomRepository, clock: appClock}
}

func (s *roomService) ListBranches(ctx context.Context) ([]models.Branch, error) {
	branches, err := s.repository.ListBranches(ctx)
	if err != nil {
		return nil, fmt.Errorf("list branches: %w", err)
	}

	return branches, nil
}

func (s *roomService) ListAmenities(ctx context.Context) ([]models.Amenity, error) {
	amenities, err := s.repository.ListAmenities(ctx)
	if err != nil {
		return nil, fmt.Errorf("list amenities: %w", err)
	}

	return amenities, nil
}

func (s *roomService) ListRooms(ctx context.Context, query models.RoomQuery) (models.RoomPage, error) {
	filter, err := roomFilter(query)
	if err != nil {
		return models.RoomPage{}, err
	}

	if query.Stay != nil {
		start, end, err := stayWindow(ctx, s.repository, *query.Stay)
		if err != nil {
			return models.RoomPage{}, err
		}

		filter.FreeFrom = &start
		filter.FreeTo = &end
	}

	// Lọc theo kiểu đặt cả khi chưa chọn ngày: tìm combo thì không liệt kê phòng không bán combo đó.
	filter.NeedsHourly = query.Kind == models.StayHour
	filter.NeedsOvernight = query.Kind == models.StayOvernight

	// Total đếm mọi phòng khớp bộ lọc, kể cả phòng kín; availableTotal chỉ đếm phòng còn trống.
	all := filter
	all.FreeFrom, all.FreeTo = nil, nil

	total, err := s.repository.CountRooms(ctx, all)
	if err != nil {
		return models.RoomPage{}, fmt.Errorf("count rooms: %w", err)
	}

	var availableTotal *int
	if query.Stay != nil {
		n, err := s.repository.CountRooms(ctx, filter)
		if err != nil {
			return models.RoomPage{}, fmt.Errorf("count available rooms: %w", err)
		}

		availableTotal = &n
	}

	page := clampPage(query.Page, total)
	offset := (page - 1) * roomsPerPage

	rooms, err := s.repository.ListRooms(ctx, filter, roomsPerPage, offset)
	if err != nil {
		return models.RoomPage{}, fmt.Errorf("list rooms: %w", err)
	}

	items := make([]models.RoomListItem, 0, len(rooms))
	for _, room := range rooms {
		item := models.RoomListItem{RoomSummary: room}

		switch {
		case query.Stay != nil && room.Booked:
			// Phòng kín không có giá: báo số đêm hoặc số giờ của khoảng khách chọn, không báo giá.
			item.Stay = bookedStay(*query.Stay)
		case query.Stay != nil:
			quote, err := priceStay(ctx, s.repository, room.Slug, *query.Stay)
			if err != nil {
				return models.RoomPage{}, fmt.Errorf("price room %s: %w", room.Slug, err)
			}

			item.Stay = &models.StayPrice{
				Kind:      quote.Quote.Kind,
				Available: true,
				Nights:    len(quote.Quote.Lines),
				Hours:     quote.Quote.Hours,
				Total:     quote.Quote.Total,
			}
		}

		items = append(items, item)
	}

	return models.RoomPage{
		Items: items, Page: page, PageSize: roomsPerPage, Total: total, AvailableTotal: availableTotal,
	}, nil
}

// bookedStay mô tả khoảng khách chọn của phòng đã kín: chỉ có số đêm hoặc số giờ, không có giá.
func bookedStay(req models.QuoteRequest) *models.StayPrice {
	switch req.Kind {
	case models.StayHour:
		return &models.StayPrice{Kind: models.StayHour, Available: false, Hours: req.Hours}
	case models.StayOvernight:
		return &models.StayPrice{Kind: models.StayOvernight, Available: false}
	}

	nights := int(req.CheckOut.Sub(req.CheckIn) / (24 * time.Hour))

	return &models.StayPrice{Kind: models.StayNight, Available: false, Nights: nights}
}

func (s *roomService) ListFeaturedRooms(ctx context.Context) ([]models.RoomSummary, error) {
	rooms, err := s.repository.ListFeaturedRooms(ctx)
	if err != nil {
		return nil, fmt.Errorf("list featured rooms: %w", err)
	}

	return rooms, nil
}

func (s *roomService) GetRoom(ctx context.Context, slug string) (models.RoomDetail, error) {
	room, err := s.repository.GetRoom(ctx, slug)
	if err != nil {
		return models.RoomDetail{}, fmt.Errorf("get room: %w", err)
	}

	settings, err := s.repository.ListSettings(ctx)
	if err != nil {
		return models.RoomDetail{}, fmt.Errorf("get room settings: %w", err)
	}

	room.Hourly, err = hourlyRule(settings)
	if err != nil {
		return models.RoomDetail{}, err
	}

	checkIn, err := settingInt(settings, settingCheckInHour)
	if err != nil {
		return models.RoomDetail{}, err
	}

	checkOut, err := settingInt(settings, settingCheckOutHour)
	if err != nil {
		return models.RoomDetail{}, err
	}

	room.CheckInTime = clockText(checkIn)
	room.CheckOutTime = clockText(checkOut)

	today := s.clock.Now()
	calendarStart := localMidnight(today)
	calendarEnd := calendarStart.AddDate(0, 0, detailCalendarDays)

	occupancies, err := s.repository.ListActiveOccupancies(ctx, room.ID, calendarStart, calendarEnd)
	if err != nil {
		return models.RoomDetail{}, fmt.Errorf("get room occupancies: %w", err)
	}

	calendar := calendarOf(occupancies, calendarStart, calendarEnd)
	room.BookedNights = calendar.BookedNights
	room.BookedHours = calendar.BookedHours

	return room, nil
}

// GetRoomAvailability trả lịch kín của phòng trong [from, to). Khoảng ngày sai trả models.ErrInvalidInput.
func (s *roomService) GetRoomAvailability(
	ctx context.Context, slug string, from, to time.Time,
) (models.Calendar, error) {
	if err := validateWindow(from, to); err != nil {
		return models.Calendar{}, err
	}

	roomID, err := s.repository.FindPublicRoomID(ctx, slug)
	if err != nil {
		return models.Calendar{}, fmt.Errorf("find room: %w", err)
	}

	start, end := windowOf(from, to)

	occupancies, err := s.repository.ListActiveOccupancies(ctx, roomID, start, end)
	if err != nil {
		return models.Calendar{}, fmt.Errorf("list occupancies: %w", err)
	}

	return calendarOf(occupancies, start, end), nil
}

// roomFilter đổi tham số của khách sang bộ lọc của repository, và kiểm tra từng giá trị.
func roomFilter(query models.RoomQuery) (models.RoomFilter, error) {
	if query.Page < 1 {
		return models.RoomFilter{}, fmt.Errorf("page %d: %w", query.Page, models.ErrInvalidInput)
	}

	if query.MinGuests != 0 && (query.MinGuests < 1 || query.MinGuests > 6) {
		return models.RoomFilter{}, fmt.Errorf("guests %d: %w", query.MinGuests, models.ErrInvalidInput)
	}

	sortOrder := query.Sort
	if sortOrder == "" {
		sortOrder = sortPriceAsc
	}

	switch sortOrder {
	case sortPriceAsc, sortPriceDesc, sortLargest:
	default:
		return models.RoomFilter{}, fmt.Errorf("sort %q: %w", sortOrder, models.ErrInvalidInput)
	}

	filter := models.RoomFilter{
		BranchSlug:   query.BranchSlug,
		MinGuests:    query.MinGuests,
		AmenitySlugs: query.AmenitySlugs,
		RoomTypes:    query.RoomTypes,
		Sort:         sortOrder,
	}

	switch query.PriceRange {
	case "":
	case "duoi-500":
		upper := priceBoundary500
		filter.PriceMax = &upper
	case "500-800":
		lower := priceBoundary500
		upper := priceBoundary800 + 1
		filter.PriceMin = &lower
		filter.PriceMax = &upper
	case "tren-800":
		lower := priceBoundary800 + 1
		filter.PriceMin = &lower
	default:
		return models.RoomFilter{}, fmt.Errorf("price range %q: %w", query.PriceRange, models.ErrInvalidInput)
	}

	return filter, nil
}

// clampPage kẹp số trang vào khoảng từ 1 đến trang cuối. Khi không có phòng nào, trang cuối là 1.
func clampPage(page, total int) int {
	last := (total + roomsPerPage - 1) / roomsPerPage
	if last < 1 {
		last = 1
	}

	if page > last {
		return last
	}

	return page
}

func hourlyRule(settings map[string]string) (models.HourlyRule, error) {
	open, err := settingInt(settings, settingHourlyOpen)
	if err != nil {
		return models.HourlyRule{}, err
	}

	closeHour, err := settingInt(settings, settingHourlyClose)
	if err != nil {
		return models.HourlyRule{}, err
	}

	minHours, err := settingInt(settings, settingHourlyMinHours)
	if err != nil {
		return models.HourlyRule{}, err
	}

	return models.HourlyRule{OpenHour: open, CloseHour: closeHour, MinHours: minHours}, nil
}

func settingInt(settings map[string]string, key string) (int, error) {
	raw, ok := settings[key]
	if !ok {
		return 0, fmt.Errorf("setting %q missing", key)
	}

	value, err := strconv.Atoi(raw)
	if err != nil {
		return 0, fmt.Errorf("setting %q: %w", key, err)
	}

	return value, nil
}

// clockText đổi giờ nguyên sang dạng HH:mm.
func clockText(hour int) string {
	return fmt.Sprintf("%02d:00", hour)
}
