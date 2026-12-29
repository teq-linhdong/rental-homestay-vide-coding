package handler

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// BookingHandler đổi request đặt phòng và tra cứu thành lời gọi service, và đổi kết quả sang response theo hợp đồng.
type BookingHandler struct {
	service service.BookingService
	logger  *slog.Logger
}

// NewBookingHandler tạo BookingHandler.
func NewBookingHandler(bookingService service.BookingService, logger *slog.Logger) *BookingHandler {
	return &BookingHandler{service: bookingService, logger: logger}
}

// CreateBooking gửi yêu cầu đặt phòng và trả đơn chờ duyệt.
func (h *BookingHandler) CreateBooking(
	ctx context.Context, request api.CreateBookingRequestObject,
) (api.CreateBookingResponseObject, error) {
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	body := request.Body

	quote, err := toQuoteRequest(body.Stay)
	if err != nil {
		return nil, err
	}

	note := ""
	if body.Guest.Notes != nil {
		note = *body.Guest.Notes
	}

	created, err := h.service.CreateBooking(ctx, models.BookingRequest{
		RoomSlug:       body.RoomSlug,
		Quote:          quote,
		Guests:         body.Guests,
		CustomerName:   body.Guest.Name,
		CustomerPhone:  body.Guest.Phone,
		CustomerEmail:  string(body.Guest.Email),
		Note:           note,
		IdempotencyKey: body.IdempotencyKey,
	})
	if err != nil {
		return nil, err
	}

	return api.CreateBooking201JSONResponse{
		Code:   created.Code,
		Status: api.BookingCreatedStatusPending,
	}, nil
}

// LookupBooking trả thông tin đơn khi mã và số điện thoại khớp.
func (h *BookingHandler) LookupBooking(
	ctx context.Context, request api.LookupBookingRequestObject,
) (api.LookupBookingResponseObject, error) {
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	booking, err := h.service.LookupBooking(ctx, request.Body.Code, request.Body.Phone)
	if err != nil {
		return nil, err
	}

	out, err := toBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.LookupBooking200JSONResponse(out), nil
}

// toQuoteRequest đọc đúng kiểu stay theo trường kind của hợp đồng.
func toQuoteRequest(stay api.BookingRequest_Stay) (models.QuoteRequest, error) {
	raw, err := stay.MarshalJSON()
	if err != nil {
		return models.QuoteRequest{}, fmt.Errorf("read stay: %w", models.ErrInvalidInput)
	}

	return quoteFromRaw(raw)
}

// quoteFromRaw đọc stay JSON theo trường kind và đổi sang yêu cầu báo giá; dùng chung cho đặt phòng và khóa lịch.
func quoteFromRaw(raw []byte) (models.QuoteRequest, error) {
	var probe struct {
		Kind string `json:"kind"`
	}
	if err := json.Unmarshal(raw, &probe); err != nil {
		return models.QuoteRequest{}, fmt.Errorf("read stay kind: %w", models.ErrInvalidInput)
	}

	switch probe.Kind {
	case models.StayNight:
		night, err := nightStayOf(raw)
		if err != nil {
			return models.QuoteRequest{}, fmt.Errorf("night stay: %w", models.ErrInvalidInput)
		}

		return models.QuoteRequest{Kind: models.StayNight, CheckIn: night.CheckIn.Time, CheckOut: night.CheckOut.Time}, nil
	case models.StayHour:
		hour, err := hourStayOf(raw)
		if err != nil {
			return models.QuoteRequest{}, fmt.Errorf("hour stay: %w", models.ErrInvalidInput)
		}

		return models.QuoteRequest{Kind: models.StayHour, Date: hour.Date.Time, StartHour: hour.StartHour, Hours: hour.Hours}, nil
	case models.StayOvernight:
		var overnight api.BookingOvernightStay
		if err := json.Unmarshal(raw, &overnight); err != nil {
			return models.QuoteRequest{}, fmt.Errorf("overnight stay: %w", models.ErrInvalidInput)
		}

		return models.QuoteRequest{Kind: models.StayOvernight, Date: overnight.Date.Time}, nil
	default:
		return models.QuoteRequest{}, fmt.Errorf("kind %q: %w", probe.Kind, models.ErrInvalidInput)
	}
}

// toBookingDetail đổi đơn sang kiểu chi tiết của hợp đồng. Số điện thoại và email không đưa ra ngoài.
func toBookingDetail(booking models.Booking) (api.BookingDetail, error) {
	out := api.BookingDetail{
		Code:          booking.Code,
		Status:        api.BookingDetailStatus(booking.Status),
		RoomName:      booking.RoomName,
		Guests:        booking.Guests,
		TotalPrice:    int(booking.TotalVND),
		HoldExpiresAt: booking.HoldExpiresAt,
	}

	if booking.StayKind == models.StayNight {
		err := out.Stay.FromBookingNightStay(api.BookingNightStay{
			Kind:     api.BookingNightStayKindNight,
			CheckIn:  openapi_types.Date{Time: booking.CheckIn},
			CheckOut: openapi_types.Date{Time: booking.CheckOut},
		})

		return out, err
	}

	if booking.StayKind == models.StayOvernight {
		err := out.Stay.FromBookingOvernightStay(api.BookingOvernightStay{
			Kind: api.BookingOvernightStayKind(models.StayOvernight),
			Date: openapi_types.Date{Time: booking.BookingDate},
		})

		return out, err
	}

	err := out.Stay.FromBookingHourStay(api.BookingHourStay{
		Kind:      api.BookingHourStayKindHour,
		Date:      openapi_types.Date{Time: booking.BookingDate},
		StartHour: booking.StartHour,
		Hours:     booking.Hours,
	})

	return out, err
}

// nightStayOf và hourStayOf đọc stay JSON đã biết kind thành đúng kiểu của hợp đồng.
func nightStayOf(raw []byte) (api.BookingNightStay, error) {
	var night api.BookingNightStay
	err := json.Unmarshal(raw, &night)

	return night, err
}

func hourStayOf(raw []byte) (api.BookingHourStay, error) {
	var hour api.BookingHourStay
	err := json.Unmarshal(raw, &hour)

	return hour, err
}
