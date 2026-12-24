package handler

import (
	"context"
	"encoding/json"
	"fmt"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/adminauth"
	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
)

// ListAdminBookings trả một trang đơn, lọc theo cơ sở và trạng thái nếu có.
func (h *BookingHandler) ListAdminBookings(
	ctx context.Context, request api.ListAdminBookingsRequestObject,
) (api.ListAdminBookingsResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	status := ""
	if request.Params.Trangthai != nil {
		status = string(*request.Params.Trangthai)
	}

	branch := ""
	if request.Params.CoSo != nil {
		branch = *request.Params.CoSo
	}

	page := 1
	if request.Params.Trang != nil {
		page = *request.Params.Trang
	}

	result, err := h.service.ListAdminBookings(ctx, branch, status, page)
	if err != nil {
		return nil, err
	}

	items := make([]api.AdminBookingListItem, 0, len(result.Items))
	for _, item := range result.Items {
		out, err := toAdminListItem(item)
		if err != nil {
			return nil, err
		}

		items = append(items, out)
	}

	return api.ListAdminBookings200JSONResponse{
		Items:    items,
		Page:     result.Page,
		PageSize: result.PageSize,
		Total:    result.Total,
	}, nil
}

// GetAdminBooking trả đơn đầy đủ, gồm thông tin khách.
func (h *BookingHandler) GetAdminBooking(
	ctx context.Context, request api.GetAdminBookingRequestObject,
) (api.GetAdminBookingResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	booking, err := h.service.GetAdminBooking(ctx, request.Code)
	if err != nil {
		return nil, err
	}

	out, err := toAdminBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.GetAdminBooking200JSONResponse(out), nil
}

// ConfirmAdminBooking xác nhận đơn đang chờ duyệt.
func (h *BookingHandler) ConfirmAdminBooking(
	ctx context.Context, request api.ConfirmAdminBookingRequestObject,
) (api.ConfirmAdminBookingResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	booking, err := h.service.ConfirmBooking(ctx, actor, request.Code)
	if err != nil {
		return nil, err
	}

	out, err := toAdminBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.ConfirmAdminBooking200JSONResponse(out), nil
}

// RejectAdminBooking từ chối đơn đang chờ duyệt, kèm lý do.
func (h *BookingHandler) RejectAdminBooking(
	ctx context.Context, request api.RejectAdminBookingRequestObject,
) (api.RejectAdminBookingResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, fmt.Errorf("thiếu lý do: %w", models.ErrInvalidInput)
	}

	booking, err := h.service.RejectBooking(ctx, actor, request.Code, request.Body.Reason)
	if err != nil {
		return nil, err
	}

	out, err := toAdminBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.RejectAdminBooking200JSONResponse(out), nil
}

// CancelAdminBooking hủy đơn đang chờ duyệt hoặc đã xác nhận, kèm lý do.
func (h *BookingHandler) CancelAdminBooking(
	ctx context.Context, request api.CancelAdminBookingRequestObject,
) (api.CancelAdminBookingResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, fmt.Errorf("thiếu lý do: %w", models.ErrInvalidInput)
	}

	booking, err := h.service.CancelBooking(ctx, actor, request.Code, request.Body.Reason)
	if err != nil {
		return nil, err
	}

	out, err := toAdminBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.CancelAdminBooking200JSONResponse(out), nil
}

// CompleteAdminBooking đánh dấu đơn đã xác nhận là hoàn thành.
func (h *BookingHandler) CompleteAdminBooking(
	ctx context.Context, request api.CompleteAdminBookingRequestObject,
) (api.CompleteAdminBookingResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	booking, err := h.service.CompleteBooking(ctx, actor, request.Code)
	if err != nil {
		return nil, err
	}

	out, err := toAdminBookingDetail(booking)
	if err != nil {
		return nil, err
	}

	return api.CompleteAdminBooking200JSONResponse(out), nil
}

// ListAdminBookingHistory trả lịch sử đổi trạng thái của đơn.
func (h *BookingHandler) ListAdminBookingHistory(
	ctx context.Context, request api.ListAdminBookingHistoryRequestObject,
) (api.ListAdminBookingHistoryResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	entries, err := h.service.ListBookingHistory(ctx, request.Code)
	if err != nil {
		return nil, err
	}

	out := make(api.ListAdminBookingHistory200JSONResponse, 0, len(entries))
	for _, entry := range entries {
		out = append(out, toHistoryEntry(entry))
	}

	return out, nil
}

// adminFromContext lấy admin đang đăng nhập; yêu cầu không có phiên trả models.ErrUnauthorized.
func adminFromContext(ctx context.Context) (models.Admin, error) {
	session, ok := adminauth.FromContext(ctx)
	if !ok {
		return models.Admin{}, fmt.Errorf("chưa đăng nhập: %w", models.ErrUnauthorized)
	}

	return session.Admin, nil
}

// toNightLines đổi giá từng đêm sang hợp đồng. Luôn trả mảng khác nil để JSON là [] chứ không phải null.
func toNightLines(lines []models.QuoteLine) []api.QuoteNightLine {
	out := make([]api.QuoteNightLine, 0, len(lines))
	for _, line := range lines {
		out = append(out, api.QuoteNightLine{
			StayDate: openapi_types.Date{Time: line.StayDate},
			Amount:   int(line.Amount),
		})
	}
	return out
}

func toAdminBookingDetail(booking models.AdminBooking) (api.AdminBookingDetail, error) {
	out := api.AdminBookingDetail{
		Code:       booking.Code,
		Status:     api.AdminBookingDetailStatus(booking.Status),
		BranchName: booking.BranchName,
		RoomName:   booking.RoomName,
		Guests:     booking.Guests,
		TotalPrice: int(booking.TotalVND),
		Lines:      toNightLines(booking.Lines),
		Customer: api.AdminBookingCustomer{
			Name:  booking.CustomerName,
			Phone: booking.CustomerPhone,
			Email: booking.CustomerEmail,
		},
		CreatedAt: booking.CreatedAt,
		UpdatedAt: booking.UpdatedAt,
	}

	if booking.Note != "" {
		note := booking.Note
		out.Customer.Notes = &note
	}

	// Hạn giữ chỗ chỉ còn ý nghĩa khi đơn đang chờ duyệt.
	if booking.Status == models.BookingPending {
		out.HoldExpiresAt = booking.HoldExpiresAt
	}

	raw, err := stayJSON(booking.Booking)
	if err != nil {
		return out, err
	}

	if err := out.Stay.UnmarshalJSON(raw); err != nil {
		return out, fmt.Errorf("stay: %w", err)
	}

	return out, nil
}

func toAdminListItem(item models.AdminBookingItem) (api.AdminBookingListItem, error) {
	out := api.AdminBookingListItem{
		Code:         item.Code,
		Status:       api.AdminBookingListItemStatus(item.Status),
		RoomName:     item.RoomName,
		CustomerName: item.CustomerName,
		CreatedAt:    item.CreatedAt,
	}

	raw, err := stayJSON(item.Booking)
	if err != nil {
		return out, err
	}

	if err := out.Stay.UnmarshalJSON(raw); err != nil {
		return out, fmt.Errorf("stay: %w", err)
	}

	return out, nil
}

// stayJSON dựng phần stay theo đúng kiểu của hợp đồng, phân biệt theo trường kind.
func stayJSON(booking models.Booking) ([]byte, error) {
	if booking.StayKind == models.StayNight {
		return json.Marshal(api.BookingNightStay{
			Kind:     api.BookingNightStayKindNight,
			CheckIn:  openapi_types.Date{Time: booking.CheckIn},
			CheckOut: openapi_types.Date{Time: booking.CheckOut},
		})
	}

	return json.Marshal(api.BookingHourStay{
		Kind:      api.BookingHourStayKindHour,
		Date:      openapi_types.Date{Time: booking.BookingDate},
		StartHour: booking.StartHour,
		Hours:     booking.Hours,
	})
}

func toHistoryEntry(entry models.BookingHistoryEntry) api.AdminBookingHistoryEntry {
	out := api.AdminBookingHistoryEntry{
		ToStatus:  api.AdminBookingHistoryEntryToStatus(entry.ToStatus),
		ChangedAt: entry.ChangedAt,
	}

	if entry.FromStatus != "" {
		from := api.AdminBookingHistoryEntryFromStatus(entry.FromStatus)
		out.FromStatus = &from
	}

	if entry.Reason != "" {
		reason := entry.Reason
		out.Reason = &reason
	}

	if entry.AdminEmail != "" {
		email := entry.AdminEmail
		out.AdminEmail = &email
	}

	return out
}
