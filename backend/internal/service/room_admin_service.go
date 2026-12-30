package service

import (
	"context"
	"fmt"
	"slices"
	"strings"

	"github.com/google/uuid"

	"happy-home/backend/internal/models"
)

// ListAdminBranches trả mọi cơ sở, kể cả đang ẩn.
func (s *roomService) ListAdminBranches(ctx context.Context) ([]models.AdminBranch, error) {
	branches, err := s.repository.ListAdminBranches(ctx)
	if err != nil {
		return nil, fmt.Errorf("list admin branches: %w", err)
	}

	return branches, nil
}

// CreateAdminBranch thêm cơ sở và trả lại cơ sở vừa lưu.
func (s *roomService) CreateAdminBranch(ctx context.Context, branch models.AdminBranchInput) (models.AdminBranch, error) {
	if err := validateAdminBranch(branch.Name, branch.District, branch.Address); err != nil {
		return models.AdminBranch{}, err
	}

	if err := s.repository.InsertBranch(ctx, branch); err != nil {
		return models.AdminBranch{}, fmt.Errorf("create branch: %w", err)
	}

	return models.AdminBranch(branch), nil
}

// UpdateAdminBranch sửa cơ sở theo slug. Ẩn cơ sở là đổi IsActive, không xóa.
func (s *roomService) UpdateAdminBranch(ctx context.Context, slug string, branch models.AdminBranchInput) (models.AdminBranch, error) {
	if err := validateAdminBranch(branch.Name, branch.District, branch.Address); err != nil {
		return models.AdminBranch{}, err
	}

	if err := s.repository.UpdateBranch(ctx, slug, branch); err != nil {
		return models.AdminBranch{}, fmt.Errorf("update branch: %w", err)
	}

	saved := models.AdminBranch(branch)
	saved.Slug = slug

	return saved, nil
}

// ListAdminRooms trả mọi phòng, kể cả đang ẩn, kèm giá chung.
func (s *roomService) ListAdminRooms(ctx context.Context) ([]models.AdminRoom, error) {
	rooms, err := s.repository.ListAdminRooms(ctx)
	if err != nil {
		return nil, fmt.Errorf("list admin rooms: %w", err)
	}

	return rooms, nil
}

// CreateAdminRoom thêm phòng và giá chung của phòng trong một giao dịch.
func (s *roomService) CreateAdminRoom(ctx context.Context, room models.AdminRoomInput) (models.AdminRoom, error) {
	if err := validateAdminRoom(room); err != nil {
		return models.AdminRoom{}, err
	}

	err := s.repository.Transact(ctx, func(txCtx context.Context) error {
		branchID, err := s.repository.FindBranchID(txCtx, room.BranchSlug)
		if err != nil {
			return fmt.Errorf("find branch: %w", err)
		}

		roomID, err := s.repository.InsertRoom(txCtx, branchID, room)
		if err != nil {
			return fmt.Errorf("insert room: %w", err)
		}

		return s.savePrices(txCtx, roomID, room)
	})
	if err != nil {
		return models.AdminRoom{}, fmt.Errorf("create room: %w", err)
	}

	return s.findAdminRoom(ctx, room.Slug)
}

// UpdateAdminRoom sửa phòng và giá chung. Đổi giá không chạm đơn đã đặt vì đơn giữ giá đã chốt.
func (s *roomService) UpdateAdminRoom(ctx context.Context, slug string, room models.AdminRoomInput) (models.AdminRoom, error) {
	if err := validateAdminRoom(room); err != nil {
		return models.AdminRoom{}, err
	}

	err := s.repository.Transact(ctx, func(txCtx context.Context) error {
		if err := s.repository.UpdateRoom(txCtx, slug, room); err != nil {
			return fmt.Errorf("update room: %w", err)
		}

		roomID, err := s.repository.FindRoomID(txCtx, slug)
		if err != nil {
			return fmt.Errorf("find room: %w", err)
		}

		return s.savePrices(txCtx, roomID, room)
	})
	if err != nil {
		return models.AdminRoom{}, fmt.Errorf("update room: %w", err)
	}

	return s.findAdminRoom(ctx, slug)
}

func (s *roomService) findAdminRoom(ctx context.Context, slug string) (models.AdminRoom, error) {
	rooms, err := s.repository.ListAdminRooms(ctx)
	if err != nil {
		return models.AdminRoom{}, fmt.Errorf("list admin rooms: %w", err)
	}

	for _, room := range rooms {
		if room.Slug == slug {
			return room, nil
		}
	}

	return models.AdminRoom{}, fmt.Errorf("find admin room %s: %w", slug, models.ErrNotFound)
}

// savePrices ghi giá một ngày và giá combo của phòng; gọi trong giao dịch.
func (s *roomService) savePrices(ctx context.Context, roomID uuid.UUID, room models.AdminRoomInput) error {
	if err := s.repository.UpsertBasePrice(ctx, roomID, room.NightPriceVND); err != nil {
		return err
	}

	return s.repository.UpsertComboPrices(ctx, roomID, room.Combos)
}

// maxRoomGuests là số khách tối đa của một phòng, khớp với hợp đồng API.
const maxRoomGuests = 20

func validateAdminBranch(name, district, address string) error {
	if strings.TrimSpace(name) == "" || strings.TrimSpace(district) == "" || strings.TrimSpace(address) == "" {
		return fmt.Errorf("thiếu tên, quận hoặc địa chỉ cơ sở: %w", models.ErrInvalidInput)
	}

	return nil
}

// validateAdminRoom kiểm tra quy tắc nghiệp vụ mà hợp đồng không diễn đạt hết:
// sức chứa, số khách đã gồm và giá.
func validateAdminRoom(room models.AdminRoomInput) error {
	if strings.TrimSpace(room.Name) == "" || strings.TrimSpace(room.Code) == "" {
		return fmt.Errorf("thiếu tên hoặc mã phòng: %w", models.ErrInvalidInput)
	}
	switch room.RoomType {
	case models.RoomStandard, models.RoomDeluxe, models.RoomPremium, models.RoomFamilySkyVilla:
	default:
		return fmt.Errorf("loại phòng không hợp lệ: %w", models.ErrInvalidInput)
	}
	if room.MaxGuests < 1 || room.MaxGuests > maxRoomGuests || room.IncludedGuests < 1 || room.IncludedGuests > room.MaxGuests {
		return fmt.Errorf("số khách không hợp lệ: %w", models.ErrInvalidInput)
	}
	if room.NightPriceVND < 1 || room.ExtraGuestFeeVND < 0 {
		return fmt.Errorf("giá không hợp lệ: %w", models.ErrInvalidInput)
	}

	return validateAdminCombos(room.Combos)
}

// validateAdminCombos kiểm tra giá combo; 0 là không bán. Combo theo giờ cần giá thêm giờ.
// Combo 7h chỉ dùng ban ngày nên phải có kèm một gói ngắn hơn cho các khung giờ còn lại.
func validateAdminCombos(combos models.ComboPrices) error {
	shorter := []int64{combos.TwoHours, combos.ThreeHours, combos.FourHours, combos.SixHours}
	if min(slices.Min(shorter), combos.SevenHours, combos.Overnight, combos.ExtraHour) < 0 {
		return fmt.Errorf("giá combo không hợp lệ: %w", models.ErrInvalidInput)
	}

	hasShorter := slices.Max(shorter) > 0
	if combos.SevenHours > 0 && !hasShorter {
		return fmt.Errorf("combo 7h cần thêm một combo giờ ngắn hơn: %w", models.ErrInvalidInput)
	}
	if hasShorter && combos.ExtraHour == 0 {
		return fmt.Errorf("thiếu giá thêm giờ: %w", models.ErrInvalidInput)
	}

	return nil
}
