package handler

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// RoomHandler trả lời các endpoint cơ sở và phòng công khai.
type RoomHandler struct {
	service service.RoomService
	logger  *slog.Logger
}

// NewRoomHandler tạo RoomHandler.
func NewRoomHandler(roomService service.RoomService, logger *slog.Logger) *RoomHandler {
	return &RoomHandler{service: roomService, logger: logger}
}

// ListBranches trả các cơ sở đang hoạt động, theo thứ tự hiển thị.
func (h *RoomHandler) ListBranches(
	ctx context.Context, _ api.ListBranchesRequestObject,
) (api.ListBranchesResponseObject, error) {
	branches, err := h.service.ListBranches(ctx)
	if err != nil {
		return nil, err
	}

	out := make(api.ListBranches200JSONResponse, 0, len(branches))
	for _, branch := range branches {
		out = append(out, toBranch(branch))
	}

	return out, nil
}

// ListAmenities trả các tiện nghi dùng để lọc.
func (h *RoomHandler) ListAmenities(
	ctx context.Context, _ api.ListAmenitiesRequestObject,
) (api.ListAmenitiesResponseObject, error) {
	amenities, err := h.service.ListAmenities(ctx)
	if err != nil {
		return nil, err
	}

	out := make(api.ListAmenities200JSONResponse, 0, len(amenities))
	for _, amenity := range amenities {
		out = append(out, api.Amenity{Slug: amenity.Slug, Label: amenity.Label})
	}

	return out, nil
}

// ListRooms trả một trang phòng. Khi có ngày hoặc giờ thì chỉ trả phòng còn trống trong khoảng đó.
func (h *RoomHandler) ListRooms(
	ctx context.Context, request api.ListRoomsRequestObject,
) (api.ListRoomsResponseObject, error) {
	params := request.Params

	stay, err := listStay(params)
	if err != nil {
		return nil, err
	}

	query := models.RoomQuery{Page: 1, Stay: stay}

	if params.Kieu != nil {
		query.Kind = listKind(*params.Kieu)
	}

	if params.CoSo != nil {
		query.BranchSlug = *params.CoSo
	}

	if params.Khach != nil {
		query.MinGuests = *params.Khach
	}

	if params.Gia != nil {
		query.PriceRange = string(*params.Gia)
	}

	if params.TienNghi != nil {
		query.AmenitySlugs = splitList(*params.TienNghi)
	}

	if params.Loai != nil {
		query.RoomTypes = splitList(*params.Loai)
	}

	if params.Xep != nil {
		query.Sort = string(*params.Xep)
	}

	if params.Trang != nil {
		query.Page = *params.Trang
	}

	page, err := h.service.ListRooms(ctx, query)
	if err != nil {
		return nil, err
	}

	items := make([]api.RoomListItem, 0, len(page.Items))
	for _, item := range page.Items {
		room := item.RoomSummary

		stay, err := toListStay(item.Stay)
		if err != nil {
			return nil, err
		}

		items = append(items, api.RoomListItem{
			Slug:             room.Slug,
			Code:             room.Code,
			RoomType:         api.RoomType(room.RoomType),
			Branch:           toRoomBranch(room.Branch),
			Name:             room.Name,
			MaxGuests:        room.MaxGuests,
			AreaM2:           room.AreaM2,
			Amenities:        toAmenities(room.Amenities),
			NightlyPriceFrom: int(room.NightlyPriceFrom),
			HourlyPriceFrom:  soldPrice(room.HourlyPriceFrom),
			HourlyFromHours:  (*api.RoomListItemHourlyFromHours)(soldPrice(int64(room.HourlyFromHours))),
			CoverImage:       toImagePtr(room.CoverImage),
			Stay:             stay,
		})
	}

	return api.ListRooms200JSONResponse{
		Items:          items,
		Page:           page.Page,
		PageSize:       page.PageSize,
		Total:          page.Total,
		AvailableTotal: page.AvailableTotal,
	}, nil
}

// listKind đổi tham số kieu sang kiểu đặt.
func listKind(kieu api.ListRoomsParamsKieu) string {
	if string(kieu) == "gio" {
		return models.StayHour
	}

	return models.StayOvernight
}

// listStay đọc khoảng khách chọn từ tham số: theo đêm cần nhan và tra, theo giờ cần ngay, tu và so-gio.
// Không chọn ngày giờ thì trả nil, kể cả khi có kieu. Chọn thiếu hoặc lẫn hai kiểu thì trả models.ErrInvalidInput.
func listStay(params api.ListRoomsParams) (*models.QuoteRequest, error) {
	hasNight := params.Nhan != nil || params.Tra != nil
	hasHour := params.Ngay != nil || params.Tu != nil || params.SoGio != nil
	byHour := params.Kieu != nil && string(*params.Kieu) == "gio"
	overnight := params.Kieu != nil && string(*params.Kieu) == "qua-dem"

	switch {
	case (byHour || overnight) && !hasNight && !hasHour:
		return nil, nil
	case overnight:
		if params.Ngay == nil || hasNight || params.Tu != nil || params.SoGio != nil {
			return nil, fmt.Errorf("combo đêm chỉ nhận ngay: %w", models.ErrInvalidInput)
		}

		return &models.QuoteRequest{Kind: models.StayOvernight, Date: params.Ngay.Time}, nil
	case byHour && hasNight:
		return nil, fmt.Errorf("thuê theo giờ không nhận nhan và tra: %w", models.ErrInvalidInput)
	case byHour:
		if params.Ngay == nil || params.Tu == nil || params.SoGio == nil {
			return nil, fmt.Errorf("thuê theo giờ thiếu ngay, tu hoặc so-gio: %w", models.ErrInvalidInput)
		}

		return &models.QuoteRequest{
			Kind: models.StayHour, Date: params.Ngay.Time, StartHour: *params.Tu, Hours: *params.SoGio,
		}, nil
	case hasHour:
		return nil, fmt.Errorf("ngay, tu và so-gio chỉ dùng khi kieu là gio: %w", models.ErrInvalidInput)
	case params.Nhan == nil && params.Tra == nil:
		return nil, nil
	case params.Nhan == nil || params.Tra == nil:
		return nil, fmt.Errorf("thuê theo đêm cần cả nhan và tra: %w", models.ErrInvalidInput)
	default:
		return &models.QuoteRequest{Kind: models.StayNight, CheckIn: params.Nhan.Time, CheckOut: params.Tra.Time}, nil
	}
}

// toListStay đổi giá của khoảng khách chọn sang phần Stay của phòng trong danh sách.
func toListStay(price *models.StayPrice) (*api.RoomListItem_Stay, error) {
	if price == nil {
		return nil, nil
	}

	var stay api.RoomListItem_Stay
	var err error

	switch {
	case price.Kind == models.StayNight && price.Available:
		err = stay.FromNightStayAvailable(api.NightStayAvailable{
			Kind:        api.NightStayAvailableKind(models.StayNight),
			IsAvailable: api.NightStayAvailableIsAvailable(true),
			Nights:      price.Nights,
			TotalPrice:  int(price.Total),
		})
	case price.Kind == models.StayNight:
		err = stay.FromNightStayBooked(api.NightStayBooked{
			Kind:        api.NightStayBookedKind(models.StayNight),
			IsAvailable: api.NightStayBookedIsAvailable(false),
			Nights:      price.Nights,
		})
	case price.Kind == models.StayOvernight && price.Available:
		err = stay.FromOvernightStayAvailable(api.OvernightStayAvailable{
			Kind:        api.OvernightStayAvailableKind(models.StayOvernight),
			IsAvailable: api.OvernightStayAvailableIsAvailable(true),
			TotalPrice:  int(price.Total),
		})
	case price.Kind == models.StayOvernight:
		err = stay.FromOvernightStayBooked(api.OvernightStayBooked{
			Kind:        api.OvernightStayBookedKind(models.StayOvernight),
			IsAvailable: api.OvernightStayBookedIsAvailable(false),
		})
	case price.Available:
		err = stay.FromHourStayAvailable(api.HourStayAvailable{
			Kind:        api.HourStayAvailableKind(models.StayHour),
			IsAvailable: api.HourStayAvailableIsAvailable(true),
			Hours:       price.Hours,
			TotalPrice:  int(price.Total),
		})
	default:
		err = stay.FromHourStayBooked(api.HourStayBooked{
			Kind:        api.HourStayBookedKind(models.StayHour),
			IsAvailable: api.HourStayBookedIsAvailable(false),
			Hours:       price.Hours,
		})
	}

	if err != nil {
		return nil, fmt.Errorf("đổi giá khoảng chọn: %w", err)
	}

	return &stay, nil
}

// ListFeaturedRooms trả phòng nổi bật trên trang chủ.
func (h *RoomHandler) ListFeaturedRooms(
	ctx context.Context, _ api.ListFeaturedRoomsRequestObject,
) (api.ListFeaturedRoomsResponseObject, error) {
	rooms, err := h.service.ListFeaturedRooms(ctx)
	if err != nil {
		return nil, err
	}

	out := make(api.ListFeaturedRooms200JSONResponse, 0, len(rooms))
	for _, room := range rooms {
		out = append(out, toRoomSummary(room))
	}

	return out, nil
}

// GetRoomAvailability trả lịch kín của phòng trong khoảng ngày khách xem.
func (h *RoomHandler) GetRoomAvailability(
	ctx context.Context, request api.GetRoomAvailabilityRequestObject,
) (api.GetRoomAvailabilityResponseObject, error) {
	calendar, err := h.service.GetRoomAvailability(ctx, request.Slug, request.Params.TuNgay.Time, request.Params.DenNgay.Time)
	if err != nil {
		return nil, err
	}

	bookedNights, err := parseDates(calendar.BookedNights)
	if err != nil {
		return nil, err
	}

	return api.GetRoomAvailability200JSONResponse{
		BookedNights: bookedNights,
		BookedHours:  bookedHours(calendar.BookedHours),
	}, nil
}

// GetRoom trả chi tiết một phòng, kèm lịch kín của 60 ngày từ hôm nay.
func (h *RoomHandler) GetRoom(
	ctx context.Context, request api.GetRoomRequestObject,
) (api.GetRoomResponseObject, error) {
	room, err := h.service.GetRoom(ctx, request.Slug)
	if err != nil {
		return nil, err
	}

	out, err := toRoomDetail(room)
	if err != nil {
		return nil, err
	}

	return api.GetRoom200JSONResponse(out), nil
}

// splitList tách tham số dạng "a,b,c", bỏ khoảng trắng, phần rỗng và phần trùng.
func splitList(raw string) []string {
	seen := make(map[string]bool)
	values := make([]string, 0)

	for _, part := range strings.Split(raw, ",") {
		value := strings.TrimSpace(part)
		if value == "" || seen[value] {
			continue
		}

		seen[value] = true
		values = append(values, value)
	}

	return values
}

func toBranch(branch models.Branch) api.Branch {
	out := api.Branch{
		Slug:     branch.Slug,
		Name:     branch.Name,
		District: branch.District,
		Address:  branch.Address,
		MapUrl:   branch.MapURL,
		Combos:   make([]api.BranchCombos, 0, len(branch.Combos)),
	}
	for _, combo := range branch.Combos {
		out.Combos = append(out.Combos, api.BranchCombos(combo))
	}

	if branch.Location != nil {
		out.Location = &struct {
			Lat float64 `json:"lat"`
			Lng float64 `json:"lng"`
		}{Lat: branch.Location.Lat, Lng: branch.Location.Lng}
	}

	return out
}

func toRoomBranch(branch models.RoomBranch) api.RoomBranch {
	return api.RoomBranch{Slug: branch.Slug, Name: branch.Name, District: branch.District}
}

func toAmenities(amenities []models.Amenity) []api.Amenity {
	out := make([]api.Amenity, 0, len(amenities))
	for _, amenity := range amenities {
		out = append(out, api.Amenity{Slug: amenity.Slug, Label: amenity.Label})
	}

	return out
}

func toImagePtr(image *models.Image) *api.RoomImage {
	if image == nil {
		return nil
	}

	return &api.RoomImage{Alt: image.Alt, Url: image.URL}
}

func toRoomSummary(room models.RoomSummary) api.RoomSummary {
	return api.RoomSummary{
		Slug:             room.Slug,
		Code:             room.Code,
		RoomType:         api.RoomType(room.RoomType),
		Branch:           toRoomBranch(room.Branch),
		Name:             room.Name,
		MaxGuests:        room.MaxGuests,
		AreaM2:           room.AreaM2,
		Amenities:        toAmenities(room.Amenities),
		NightlyPriceFrom: int(room.NightlyPriceFrom),
		HourlyPriceFrom:  soldPrice(room.HourlyPriceFrom),
		HourlyFromHours:  (*api.RoomSummaryHourlyFromHours)(soldPrice(int64(room.HourlyFromHours))),
		CoverImage:       toImagePtr(room.CoverImage),
	}
}

func toRoomDetail(room models.RoomDetail) (api.RoomDetail, error) {
	images := make([]api.RoomImage, 0, len(room.Images))
	for _, image := range room.Images {
		images = append(images, api.RoomImage{Alt: image.Alt, Url: image.URL})
	}

	tiers := make([]api.PriceTier, 0, len(room.PriceTiers))
	for _, tier := range room.PriceTiers {
		tiers = append(tiers, api.PriceTier{Label: tier.Label, Price: int(tier.Price)})
	}

	features := room.Features
	if features == nil {
		features = []string{}
	}

	rules := room.Rules
	if rules == nil {
		rules = []string{}
	}

	bookedNights, err := parseDates(room.BookedNights)
	if err != nil {
		return api.RoomDetail{}, err
	}

	out := api.RoomDetail{
		Slug:                room.Slug,
		Code:                room.Code,
		RoomType:            api.RoomType(room.RoomType),
		Name:                room.Name,
		MaxGuests:           room.MaxGuests,
		AreaM2:              room.AreaM2,
		Amenities:           toAmenities(room.Amenities),
		NightlyPriceFrom:    int(room.NightlyPriceFrom),
		HourlyPriceFrom:     soldPrice(room.HourlyPriceFrom),
		HourlyFromHours:     (*api.RoomDetailHourlyFromHours)(soldPrice(int64(room.HourlyFromHours))),
		CoverImage:          toImagePtr(room.CoverImage),
		Floor:               room.Floor,
		Description:         room.Description,
		Images:              images,
		Features:            features,
		CheckInTime:         room.CheckInTime,
		CheckOutTime:        room.CheckOutTime,
		PriceTiers:          tiers,
		Rules:               rules,
		CancellationSummary: room.CancellationSummary,
		Hourly: api.HourlyRule{
			OpenHour:  room.Hourly.OpenHour,
			CloseHour: room.Hourly.CloseHour,
			MinHours:  room.Hourly.MinHours,
		},
		ComboPrices: toComboPrices(room.Combos),
	}

	out.Branch.Slug = room.Branch.Slug
	out.Branch.Name = room.Branch.Name
	out.Branch.District = room.Branch.District
	out.Branch.Address = room.Branch.Address
	out.Branch.MapUrl = room.Branch.MapURL

	if room.Branch.Location != nil {
		out.Branch.Location = &struct {
			Lat float64 `json:"lat"`
			Lng float64 `json:"lng"`
		}{Lat: room.Branch.Location.Lat, Lng: room.Branch.Location.Lng}
	}

	out.BookedNights = bookedNights
	out.BookedHours = bookedHours(room.BookedHours)

	return out, nil
}

// parseDates đổi danh sách ngày YYYY-MM-DD sang kiểu ngày của hợp đồng.
func parseDates(values []string) ([]openapi_types.Date, error) {
	out := make([]openapi_types.Date, 0, len(values))
	for _, value := range values {
		date, err := parseDate(value)
		if err != nil {
			return nil, err
		}

		out = append(out, date)
	}

	return out, nil
}

// parseDate đổi chuỗi YYYY-MM-DD do service tạo sang kiểu ngày của hợp đồng.
func parseDate(value string) (openapi_types.Date, error) {
	t, err := time.Parse("2006-01-02", value)
	if err != nil {
		return openapi_types.Date{}, fmt.Errorf("parse date %q: %w", value, err)
	}

	return openapi_types.Date{Time: t}, nil
}

// bookedHours trả map giờ kín theo ngày; nil được đổi thành map rỗng để JSON là {}.
func bookedHours(byDay map[string][]int) api.BookedHours {
	out := make(api.BookedHours, len(byDay))
	for day, hours := range byDay {
		out[day] = hours
	}

	return out
}

// GetRoomQuote báo giá đơn theo đêm (nhan, tra) hoặc theo giờ (kieu=gio, ngay, tu, so-gio).
func (h *RoomHandler) GetRoomQuote(
	ctx context.Context, request api.GetRoomQuoteRequestObject,
) (api.GetRoomQuoteResponseObject, error) {
	params := request.Params

	req := models.QuoteRequest{Kind: quoteNightKind, StartHour: -1}

	if params.Kieu != nil {
		switch string(*params.Kieu) {
		case "gio":
			req.Kind = quoteHourKind
		case "qua-dem":
			req.Kind = models.StayOvernight
		default:
			return nil, fmt.Errorf("kieu %q: %w", *params.Kieu, models.ErrInvalidInput)
		}
	}

	if params.Combo != nil {
		req.Combo = string(*params.Combo)
	}

	if params.Nhan != nil {
		req.CheckIn = params.Nhan.Time
	}

	if params.Tra != nil {
		req.CheckOut = params.Tra.Time
	}

	if params.Ngay != nil {
		req.Date = params.Ngay.Time
	}

	if params.Tu != nil {
		req.StartHour = *params.Tu
	}

	if params.SoGio != nil {
		req.Hours = *params.SoGio
	}

	quote, err := h.service.GetRoomQuote(ctx, request.Slug, req)
	if err != nil {
		return nil, err
	}

	out, err := toRoomQuote(quote)
	if err != nil {
		return nil, err
	}

	return api.GetRoomQuote200JSONResponse(out), nil
}

// toRoomQuote đổi kết quả báo giá sang kiểu union của hợp đồng.
func toRoomQuote(quote models.Quote) (api.RoomQuote, error) {
	var out api.RoomQuote

	if quote.Kind == quoteHourKind {
		var chosen *int
		if quote.ChosenPrice != nil {
			value := int(*quote.ChosenPrice)
			chosen = &value
		}

		err := out.FromQuoteHour(api.QuoteHour{
			AppliedCombo: api.QuoteHourAppliedCombo(quote.AppliedCombo),
			ExtraHours:   quote.ExtraHours,
			ChosenPrice:  chosen,
			Kind:         api.QuoteHourKind(quoteHourKind),
			Date:         openapi_types.Date{Time: quote.Date},
			StartHour:    quote.StartHour,
			Hours:        quote.Hours,
			TotalPrice:   int(quote.Total),
		})

		return out, err
	}

	if quote.Kind == models.StayOvernight {
		err := out.FromQuoteOvernight(api.QuoteOvernight{
			Kind:       api.QuoteOvernightKind(models.StayOvernight),
			Date:       openapi_types.Date{Time: quote.Date},
			TotalPrice: int(quote.Total),
		})

		return out, err
	}

	lines := make([]api.QuoteNightLine, 0, len(quote.Lines))
	for _, line := range quote.Lines {
		lines = append(lines, api.QuoteNightLine{
			StayDate: openapi_types.Date{Time: line.StayDate},
			Amount:   int(line.Amount),
		})
	}

	err := out.FromQuoteNight(api.QuoteNight{
		Kind:       api.QuoteNightKind(quoteNightKind),
		CheckIn:    openapi_types.Date{Time: quote.CheckIn},
		CheckOut:   openapi_types.Date{Time: quote.CheckOut},
		Nights:     len(quote.Lines),
		TotalPrice: int(quote.Total),
		Lines:      lines,
	})

	return out, err
}

// Kiểu đơn báo giá, khớp với hợp đồng.
const (
	quoteNightKind = "night"
	quoteHourKind  = "hour"
)

func toComboPrices(prices models.ComboPrices) api.ComboPrices {
	return api.ComboPrices{
		TwoHours:   soldPrice(prices.TwoHours),
		ThreeHours: soldPrice(prices.ThreeHours),
		FourHours:  soldPrice(prices.FourHours),
		SixHours:   soldPrice(prices.SixHours),
		SevenHours: soldPrice(prices.SevenHours),
		Overnight:  soldPrice(prices.Overnight),
		ExtraHour:  soldPrice(prices.ExtraHour),
	}
}

// soldPrice đổi giá 0 (không bán) thành null của hợp đồng.
func soldPrice(price int64) *int {
	if price == 0 {
		return nil
	}

	value := int(price)

	return &value
}
