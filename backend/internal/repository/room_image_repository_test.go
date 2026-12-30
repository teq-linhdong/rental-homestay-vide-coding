package repository_test

import (
	"errors"
	"testing"

	"github.com/google/uuid"

	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
)

// Test này kiểm tra ảnh mới nằm cuối, URL được ghép từ gốc công khai, và thứ tự đổi được lưu xuống database.
func TestRoomImagesAppendOrderAndDelete(t *testing.T) {
	_, pool := seededRooms(t)
	images := repository.NewRoomImageRepository(pool, "https://img.test/")
	ctx := t.Context()

	roomID := roomIDBySlug(t, pool, "phong-ban-cong")
	first, err := images.AppendRoomImage(ctx, roomID, "rooms/phong-ban-cong/a.jpg", "Một")
	if err != nil {
		t.Fatalf("AppendRoomImage(a) error = %v", err)
	}
	second, err := images.AppendRoomImage(ctx, roomID, "rooms/phong-ban-cong/b.png", "Hai")
	if err != nil {
		t.Fatalf("AppendRoomImage(b) error = %v", err)
	}

	if second.URL != "https://img.test/rooms/phong-ban-cong/b.png" {
		t.Errorf("URL = %q, muốn ghép với gốc công khai", second.URL)
	}

	list, err := images.ListRoomImages(ctx, roomID)
	if err != nil {
		t.Fatalf("ListRoomImages() error = %v", err)
	}
	if last := list[len(list)-1]; last.ID != second.ID || last.SortOrder <= list[len(list)-2].SortOrder {
		t.Fatalf("ảnh mới không nằm cuối: %+v", list)
	}

	if err := images.UpdateRoomImageSortOrder(ctx, roomID, second.ID, 0); err != nil {
		t.Fatalf("UpdateRoomImageSortOrder() error = %v", err)
	}
	if err := images.UpdateRoomImageSortOrder(ctx, roomID, first.ID, 1); err != nil {
		t.Fatalf("UpdateRoomImageSortOrder() error = %v", err)
	}
	if list, _ := images.ListRoomImages(ctx, roomID); list[0].ID != second.ID || list[1].ID != first.ID {
		t.Errorf("sau khi đổi thứ tự, ảnh đầu = %d, muốn %d", list[0].ID, second.ID)
	}

	if err := images.DeleteRoomImage(ctx, roomID, first.ID); err != nil {
		t.Fatalf("DeleteRoomImage() error = %v", err)
	}
	if err := images.DeleteRoomImage(ctx, roomID, first.ID); !errors.Is(err, models.ErrNotFound) {
		t.Errorf("DeleteRoomImage() lần hai error = %v, muốn ErrNotFound", err)
	}
}

func roomIDBySlug(t *testing.T, pool *pgxpool.Pool, slug string) uuid.UUID {
	t.Helper()
	id, err := repository.NewRoomRepository(pool, "").FindRoomID(t.Context(), slug)
	if err != nil {
		t.Fatalf("FindRoomID(%s) error = %v", slug, err)
	}

	return id
}
