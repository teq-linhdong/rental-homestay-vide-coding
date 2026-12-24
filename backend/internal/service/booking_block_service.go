package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"happy-home/backend/internal/models"
)

// maxBlockReasonLen là số ký tự tối đa của lý do khóa lịch, khớp với hợp đồng.
const maxBlockReasonLen = 200

// ListRoomBlocks trả khóa của phòng trong khoảng ngày, theo cùng quy tắc khoảng ngày của lịch trống.
func (s *bookingService) ListRoomBlocks(
	ctx context.Context, slug string, from, to time.Time,
) ([]models.RoomBlock, error) {
	if err := validateWindow(from, to); err != nil {
		return nil, err
	}

	room, err := s.rooms.GetRoom(ctx, slug)
	if err != nil {
		return nil, fmt.Errorf("find room: %w", err)
	}

	start, end := windowOf(from, to)

	return s.bookings.ListRoomBlocks(ctx, room.ID, start, end)
}

// CreateRoomBlock khóa khoảng đêm hoặc khung giờ của phòng. Giờ được tính như đơn đặt phòng.
func (s *bookingService) CreateRoomBlock(
	ctx context.Context, actor models.Admin, slug string, stay models.QuoteRequest, reason string,
) (models.RoomBlock, error) {
	reason = strings.TrimSpace(reason)
	if reason == "" || utf8.RuneCountInString(reason) > maxBlockReasonLen {
		return models.RoomBlock{}, fmt.Errorf("lý do khóa không hợp lệ: %w", models.ErrInvalidInput)
	}

	room, err := s.rooms.GetRoom(ctx, slug)
	if err != nil {
		return models.RoomBlock{}, fmt.Errorf("find room: %w", err)
	}

	start, end, err := stayWindow(ctx, s.rooms, stay)
	if err != nil {
		return models.RoomBlock{}, err
	}

	var block models.RoomBlock

	err = s.bookings.Transact(ctx, func(txCtx context.Context) error {
		created, err := s.bookings.CreateRoomBlock(txCtx, room.ID, reason, start, end)
		if err != nil {
			return err
		}

		block = created

		return s.recordBlockAudit(txCtx, actor, "create", block.ID, nil, blockJSON(block))
	})

	return block, err
}

// DeleteRoomBlock mở khóa; ghi nhật ký với khoảng và lý do cũ.
func (s *bookingService) DeleteRoomBlock(ctx context.Context, actor models.Admin, id int64) error {
	return s.bookings.Transact(ctx, func(txCtx context.Context) error {
		block, err := s.bookings.FindRoomBlock(txCtx, id)
		if err != nil {
			return err
		}

		if err := s.bookings.DeactivateRoomBlock(txCtx, id); err != nil {
			return err
		}

		return s.recordBlockAudit(txCtx, actor, "delete", id, blockJSON(block), nil)
	})
}

func (s *bookingService) recordBlockAudit(
	ctx context.Context, actor models.Admin, action string, id int64, before, after []byte,
) error {
	return s.bookings.InsertAuditEvent(ctx, models.AuditEvent{
		AdminID:  actor.ID,
		Entity:   "room_block",
		EntityID: fmt.Sprint(id),
		Action:   action,
		Before:   before,
		After:    after,
		At:       s.clock.Now(),
	})
}

func blockJSON(block models.RoomBlock) []byte {
	raw, err := json.Marshal(map[string]any{
		"startAt": block.StartAt.UTC().Format(time.RFC3339),
		"endAt":   block.EndAt.UTC().Format(time.RFC3339),
		"reason":  block.Reason,
	})
	if err != nil {
		return nil
	}

	return raw
}
