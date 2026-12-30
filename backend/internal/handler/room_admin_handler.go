package handler

import (
	"context"
	"fmt"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
)

// ListAdminBranches trả mọi cơ sở, kể cả đang ẩn.
func (h *RoomHandler) ListAdminBranches(
	ctx context.Context, _ api.ListAdminBranchesRequestObject,
) (api.ListAdminBranchesResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	branches, err := h.service.ListAdminBranches(ctx)
	if err != nil {
		return nil, err
	}

	items := make([]api.AdminBranch, 0, len(branches))
	for _, branch := range branches {
		items = append(items, toAdminBranch(branch))
	}

	return api.ListAdminBranches200JSONResponse{Items: items}, nil
}

// CreateAdminBranch thêm cơ sở.
func (h *RoomHandler) CreateAdminBranch(
	ctx context.Context, request api.CreateAdminBranchRequestObject,
) (api.CreateAdminBranchResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	branch, err := h.service.CreateAdminBranch(ctx, models.AdminBranchInput{
		Slug:     request.Body.Slug,
		Name:     request.Body.Name,
		District: request.Body.District,
		Address:  request.Body.Address,
		MapURL:   request.Body.MapUrl,
		IsActive: request.Body.IsActive,
	})
	if err != nil {
		return nil, err
	}

	return api.CreateAdminBranch201JSONResponse(toAdminBranch(branch)), nil
}

// UpdateAdminBranch sửa cơ sở hoặc ẩn/hiện cơ sở.
func (h *RoomHandler) UpdateAdminBranch(
	ctx context.Context, request api.UpdateAdminBranchRequestObject,
) (api.UpdateAdminBranchResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	branch, err := h.service.UpdateAdminBranch(ctx, request.Slug, models.AdminBranchInput{
		Name:     request.Body.Name,
		District: request.Body.District,
		Address:  request.Body.Address,
		MapURL:   request.Body.MapUrl,
		IsActive: request.Body.IsActive,
	})
	if err != nil {
		return nil, err
	}

	return api.UpdateAdminBranch200JSONResponse(toAdminBranch(branch)), nil
}

// ListAdminRooms trả mọi phòng, kể cả đang ẩn, kèm giá chung.
func (h *RoomHandler) ListAdminRooms(
	ctx context.Context, _ api.ListAdminRoomsRequestObject,
) (api.ListAdminRoomsResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}

	rooms, err := h.service.ListAdminRooms(ctx)
	if err != nil {
		return nil, err
	}

	items := make([]api.AdminRoom, 0, len(rooms))
	for _, room := range rooms {
		items = append(items, toAdminRoom(room))
	}

	return api.ListAdminRooms200JSONResponse{Items: items}, nil
}

// CreateAdminRoom thêm phòng và giá chung.
func (h *RoomHandler) CreateAdminRoom(
	ctx context.Context, request api.CreateAdminRoomRequestObject,
) (api.CreateAdminRoomResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	body := request.Body
	room, err := h.service.CreateAdminRoom(ctx, models.AdminRoomInput{
		Slug:             body.Slug,
		BranchSlug:       body.BranchSlug,
		Code:             body.Code,
		RoomType:         string(body.RoomType),
		Name:             body.Name,
		Description:      body.Description,
		MaxGuests:        body.MaxGuests,
		IncludedGuests:   body.IncludedGuests,
		ExtraGuestFeeVND: int64(body.ExtraGuestFeeVnd),
		IsActive:         body.IsActive,
		NightPriceVND:    int64(body.NightPrice),
		Combos:           fromComboPrices(body.ComboPrices),
	})
	if err != nil {
		return nil, err
	}

	return api.CreateAdminRoom201JSONResponse(toAdminRoom(room)), nil
}

// UpdateAdminRoom sửa phòng, giá chung hoặc ẩn/hiện phòng.
func (h *RoomHandler) UpdateAdminRoom(
	ctx context.Context, request api.UpdateAdminRoomRequestObject,
) (api.UpdateAdminRoomResponseObject, error) {
	if _, err := adminFromContext(ctx); err != nil {
		return nil, err
	}
	if request.Body == nil {
		return nil, fmt.Errorf("thiếu nội dung: %w", models.ErrInvalidInput)
	}

	body := request.Body
	room, err := h.service.UpdateAdminRoom(ctx, request.Slug, models.AdminRoomInput{
		Code:             body.Code,
		RoomType:         string(body.RoomType),
		Name:             body.Name,
		Description:      body.Description,
		MaxGuests:        body.MaxGuests,
		IncludedGuests:   body.IncludedGuests,
		ExtraGuestFeeVND: int64(body.ExtraGuestFeeVnd),
		IsActive:         body.IsActive,
		NightPriceVND:    int64(body.NightPrice),
		Combos:           fromComboPrices(body.ComboPrices),
	})
	if err != nil {
		return nil, err
	}

	return api.UpdateAdminRoom200JSONResponse(toAdminRoom(room)), nil
}

func toAdminBranch(branch models.AdminBranch) api.AdminBranch {
	return api.AdminBranch{
		Slug:     branch.Slug,
		Name:     branch.Name,
		District: branch.District,
		Address:  branch.Address,
		MapUrl:   branch.MapURL,
		IsActive: branch.IsActive,
	}
}

func toAdminRoom(room models.AdminRoom) api.AdminRoom {
	return api.AdminRoom{
		Slug:             room.Slug,
		BranchSlug:       room.BranchSlug,
		Code:             room.Code,
		RoomType:         api.RoomType(room.RoomType),
		Name:             room.Name,
		Description:      room.Description,
		MaxGuests:        room.MaxGuests,
		IncludedGuests:   room.IncludedGuests,
		ExtraGuestFeeVnd: int(room.ExtraGuestFeeVND),
		IsActive:         room.IsActive,
		NightPrice:       int(room.NightPriceVND),
		ComboPrices:      toComboPrices(room.Combos),
		ImageCount:       room.ImageCount,
	}
}

func fromComboPrices(prices api.ComboPrices) models.ComboPrices {
	return models.ComboPrices{
		TwoHours:   offeredPrice(prices.TwoHours),
		ThreeHours: offeredPrice(prices.ThreeHours),
		FourHours:  offeredPrice(prices.FourHours),
		SixHours:   offeredPrice(prices.SixHours),
		SevenHours: offeredPrice(prices.SevenHours),
		Overnight:  offeredPrice(prices.Overnight),
		ExtraHour:  offeredPrice(prices.ExtraHour),
	}
}

// offeredPrice đổi null của hợp đồng (không bán) thành 0.
func offeredPrice(price *int) int64 {
	if price == nil {
		return 0
	}

	return int64(*price)
}
