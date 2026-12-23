package handler

import (
	"context"
	"net/http"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/problem"
)

// PendingHandler trả 501 cho các endpoint của hợp đồng giai đoạn 3 mà chưa có xử lý thật.
// Mỗi việc 3.x khi làm xong thì xóa method tương ứng ở đây và thay bằng handler thật.
type PendingHandler struct{}

// notImplemented tạo lỗi 501 theo định dạng chung.
func notImplemented(ctx context.Context) api.NotImplementedApplicationProblemPlusJSONResponse {
	return api.NotImplementedApplicationProblemPlusJSONResponse(problem.New(ctx, http.StatusNotImplemented, "Chưa triển khai"))
}

// GetRoomAvailability trả 501 cho tới việc 3.3.
func (PendingHandler) GetRoomAvailability(
	ctx context.Context, _ api.GetRoomAvailabilityRequestObject,
) (api.GetRoomAvailabilityResponseObject, error) {
	return api.GetRoomAvailability501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// GetRoomQuote trả 501 cho tới việc 3.4.
func (PendingHandler) GetRoomQuote(
	ctx context.Context, _ api.GetRoomQuoteRequestObject,
) (api.GetRoomQuoteResponseObject, error) {
	return api.GetRoomQuote501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// CreateBooking trả 501 cho tới việc 3.5.
func (PendingHandler) CreateBooking(
	ctx context.Context, _ api.CreateBookingRequestObject,
) (api.CreateBookingResponseObject, error) {
	return api.CreateBooking501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}
