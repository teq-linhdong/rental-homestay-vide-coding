package repository_test

import (
	"errors"
	"testing"

	"happy-home/backend/internal/clientip"
	"happy-home/backend/internal/models"
)

// TestBlockedNightsCannotBeBookedUntilUnblocked: khóa đêm chặn khách đặt; mở khóa thì đặt được.
func TestBlockedNightsCannotBeBookedUntilUnblocked(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	ctx := clientip.NewContext(t.Context(), "203.0.113.120")

	block, err := svc.CreateRoomBlock(t.Context(), admin, "phong-ban-cong",
		models.QuoteRequest{Kind: models.StayNight, CheckIn: utcDay(2027, 10, 1), CheckOut: utcDay(2027, 10, 3)},
		"Sửa điều hòa")
	if err != nil {
		t.Fatalf("CreateRoomBlock() error = %v", err)
	}

	if _, err := svc.CreateBooking(ctx, nightRequest("key-block-0001", "0900000201", utcDay(2027, 10, 1), utcDay(2027, 10, 3))); !errors.Is(err, models.ErrConflict) {
		t.Fatalf("đặt đêm đã khóa: error = %v, want models.ErrConflict", err)
	}

	blocks, err := svc.ListRoomBlocks(t.Context(), "phong-ban-cong", utcDay(2027, 9, 30), utcDay(2027, 10, 5))
	if err != nil {
		t.Fatalf("ListRoomBlocks() error = %v", err)
	}

	if len(blocks) != 1 || blocks[0].ID != block.ID || blocks[0].Reason != "Sửa điều hòa" {
		t.Fatalf("khóa trong khoảng = %+v, want đúng khóa vừa tạo", blocks)
	}

	if err := svc.DeleteRoomBlock(t.Context(), admin, block.ID); err != nil {
		t.Fatalf("DeleteRoomBlock() error = %v", err)
	}

	if _, err := svc.CreateBooking(ctx, nightRequest("key-block-0002", "0900000202", utcDay(2027, 10, 1), utcDay(2027, 10, 3))); err != nil {
		t.Errorf("sau khi mở khóa, đặt lại: error = %v, want thành công", err)
	}
}

// TestBlockOverlappingBookingIsConflict: khóa chồng lên đơn đã có thì bị từ chối.
func TestBlockOverlappingBookingIsConflict(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)
	createPendingBooking(t, svc, "key-block-0003", "0900000203", utcDay(2027, 11, 1), utcDay(2027, 11, 3))

	_, err := svc.CreateRoomBlock(t.Context(), admin, "phong-ban-cong",
		models.QuoteRequest{Kind: models.StayNight, CheckIn: utcDay(2027, 11, 2), CheckOut: utcDay(2027, 11, 4)},
		"Bảo trì")
	if !errors.Is(err, models.ErrConflict) {
		t.Errorf("khóa chồng lên đơn: error = %v, want models.ErrConflict", err)
	}
}

// TestBlockNeedsReasonAndKnownBlock: lý do trống bị từ chối; mở khóa không tồn tại trả not found.
func TestBlockNeedsReasonAndKnownBlock(t *testing.T) {
	t.Parallel()

	svc, _, admin, _ := newAdminBookingFixture(t)

	_, err := svc.CreateRoomBlock(t.Context(), admin, "phong-ban-cong",
		models.QuoteRequest{Kind: models.StayNight, CheckIn: utcDay(2027, 12, 1), CheckOut: utcDay(2027, 12, 3)},
		"  ")
	if !errors.Is(err, models.ErrInvalidInput) {
		t.Errorf("khóa không có lý do: error = %v, want models.ErrInvalidInput", err)
	}

	if err := svc.DeleteRoomBlock(t.Context(), admin, 999999); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("mở khóa không tồn tại: error = %v, want models.ErrNotFound", err)
	}
}
