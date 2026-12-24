package handler

import (
	"context"

	"github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
)

// GetAdminCalendar trả lịch phòng của một cơ sở trong khoảng ngày.
func (h *BookingHandler) GetAdminCalendar(
	ctx context.Context, request api.GetAdminCalendarRequestObject,
) (api.GetAdminCalendarResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	calendar, err := h.service.AdminCalendar(ctx, request.Params.CoSo, request.Params.TuNgay.Time, request.Params.DenNgay.Time)
	if err != nil {
		return nil, err
	}

	return api.GetAdminCalendar200JSONResponse(toAdminCalendar(calendar)), nil
}

func toAdminCalendar(calendar models.AdminCalendar) api.AdminCalendar {
	out := api.AdminCalendar{
		From:  types.Date{Time: calendar.From},
		To:    types.Date{Time: calendar.To},
		Rooms: make([]api.AdminCalendarRoom, 0, len(calendar.Rooms)),
	}
	out.Branch.Slug = calendar.Branch.Slug
	out.Branch.Name = calendar.Branch.Name

	for _, lane := range calendar.Rooms {
		items := make([]api.AdminCalendarItem, 0, len(lane.Items))
		for _, item := range lane.Items {
			items = append(items, toAdminCalendarItem(item))
		}

		out.Rooms = append(out.Rooms, api.AdminCalendarRoom{Slug: lane.Slug, Name: lane.Name, Items: items})
	}

	return out
}

func toAdminCalendarItem(item models.CalendarOccupancy) api.AdminCalendarItem {
	out := api.AdminCalendarItem{
		Kind:    api.AdminCalendarItemKind(item.Kind),
		StartAt: item.StartAt,
		EndAt:   item.EndAt,
	}

	if item.Kind == "block" {
		id := item.ID
		reason := item.BlockReason
		out.BlockId = &id
		out.Reason = &reason

		return out
	}

	code := item.BookingCode
	status := api.AdminCalendarItemStatus(item.BookingStatus)
	out.BookingCode = &code
	out.Status = &status

	return out
}
