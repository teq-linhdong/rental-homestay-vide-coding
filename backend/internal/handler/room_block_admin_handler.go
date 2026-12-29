package handler

import (
	"context"
	"fmt"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
)

// ListAdminRoomBlocks trả khóa của phòng trong khoảng ngày.
func (h *BookingHandler) ListAdminRoomBlocks(
	ctx context.Context, request api.ListAdminRoomBlocksRequestObject,
) (api.ListAdminRoomBlocksResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	blocks, err := h.service.ListRoomBlocks(ctx, request.Slug, request.Params.TuNgay.Time, request.Params.DenNgay.Time)
	if err != nil {
		return nil, err
	}

	out := make(api.ListAdminRoomBlocks200JSONResponse, 0, len(blocks))
	for _, block := range blocks {
		out = append(out, toRoomBlock(block))
	}

	return out, nil
}

// CreateAdminRoomBlock khóa một khoảng đêm hoặc khung giờ của phòng.
func (h *BookingHandler) CreateAdminRoomBlock(
	ctx context.Context, request api.CreateAdminRoomBlockRequestObject,
) (api.CreateAdminRoomBlockResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	raw, err := request.Body.Stay.MarshalJSON()
	if err != nil {
		return nil, fmt.Errorf("read stay: %w", models.ErrInvalidInput)
	}

	stay, err := quoteFromRaw(raw)
	if err != nil {
		return nil, err
	}

	// Khóa phòng chỉ theo đêm hoặc theo giờ; combo đêm là kiểu của đơn đặt.
	if stay.Kind == models.StayOvernight {
		return nil, fmt.Errorf("khóa phòng không nhận combo đêm: %w", models.ErrInvalidInput)
	}

	block, err := h.service.CreateRoomBlock(ctx, actor, request.Slug, stay, request.Body.Reason)
	if err != nil {
		return nil, err
	}

	return api.CreateAdminRoomBlock201JSONResponse(toRoomBlock(block)), nil
}

// DeleteAdminRoomBlock mở lại khoảng đã khóa.
func (h *BookingHandler) DeleteAdminRoomBlock(
	ctx context.Context, request api.DeleteAdminRoomBlockRequestObject,
) (api.DeleteAdminRoomBlockResponseObject, error) {
	actor, err := adminFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if err := h.service.DeleteRoomBlock(ctx, actor, request.Id); err != nil {
		return nil, err
	}

	return api.DeleteAdminRoomBlock204Response{}, nil
}

func toRoomBlock(block models.RoomBlock) api.AdminRoomBlock {
	return api.AdminRoomBlock{
		Id:      block.ID,
		StartAt: block.StartAt,
		EndAt:   block.EndAt,
		Reason:  block.Reason,
	}
}
