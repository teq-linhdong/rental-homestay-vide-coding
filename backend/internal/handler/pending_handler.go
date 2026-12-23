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

// ListBranches trả 501 cho tới việc 3.2.
func (PendingHandler) ListBranches(
	ctx context.Context, _ api.ListBranchesRequestObject,
) (api.ListBranchesResponseObject, error) {
	return api.ListBranches501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// ListAmenities trả 501 cho tới việc 3.2.
func (PendingHandler) ListAmenities(
	ctx context.Context, _ api.ListAmenitiesRequestObject,
) (api.ListAmenitiesResponseObject, error) {
	return api.ListAmenities501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// ListRooms trả 501 cho tới việc 3.2.
func (PendingHandler) ListRooms(
	ctx context.Context, _ api.ListRoomsRequestObject,
) (api.ListRoomsResponseObject, error) {
	return api.ListRooms501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// ListFeaturedRooms trả 501 cho tới việc 3.2.
func (PendingHandler) ListFeaturedRooms(
	ctx context.Context, _ api.ListFeaturedRoomsRequestObject,
) (api.ListFeaturedRoomsResponseObject, error) {
	return api.ListFeaturedRooms501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
}

// GetRoom trả 501 cho tới việc 3.2.
func (PendingHandler) GetRoom(
	ctx context.Context, _ api.GetRoomRequestObject,
) (api.GetRoomResponseObject, error) {
	return api.GetRoom501ApplicationProblemPlusJSONResponse{NotImplementedApplicationProblemPlusJSONResponse: notImplemented(ctx)}, nil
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
