package repository_test

import (
	"context"
	"errors"
	"testing"

	"happy-home/backend/internal/models"
)

func newRoomInput(slug, code string) models.AdminRoomInput {
	return models.AdminRoomInput{
		Slug: slug, Code: code, RoomType: models.RoomDeluxe, Name: "Phòng " + code, Description: "Mô tả",
		MaxGuests: 2, IncludedGuests: 2, ExtraGuestFeeVND: 0, IsActive: true,
		NightPriceVND: 400000, Combos: comboPrices(),
	}
}

// Test này kiểm tra phòng mới có đủ giá một ngày và giá combo thì hiện ra trang công khai.
func TestAdminRoomWithComboPricesIsPublicAndCarriesBasePrice(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	branchID, err := repo.FindBranchID(ctx, "ho-tay")
	if err != nil {
		t.Fatalf("FindBranchID() error = %v", err)
	}

	err = repo.Transact(ctx, func(txCtx context.Context) error {
		roomID, err := repo.InsertRoom(txCtx, branchID, newRoomInput("phong-moi", "P.401"))
		if err != nil {
			return err
		}

		if err := repo.UpsertBasePrice(txCtx, roomID, 400000); err != nil {
			return err
		}

		return repo.UpsertComboPrices(txCtx, roomID, comboPrices())
	})
	if err != nil {
		t.Fatalf("create room error = %v", err)
	}

	if _, err := repo.GetRoom(ctx, "phong-moi"); err != nil {
		t.Fatalf("GetRoom(phong-moi) error = %v, muốn phòng công khai", err)
	}

	rooms, err := repo.ListAdminRooms(ctx)
	if err != nil {
		t.Fatalf("ListAdminRooms() error = %v", err)
	}
	found := findAdminRoom(rooms, "phong-moi")
	if found == nil || found.NightPriceVND != 400000 || found.Combos != comboPrices() {
		t.Fatalf("ListAdminRooms() phòng mới = %+v, muốn giá đêm 400000 và đủ giá combo", found)
	}
}

// Phòng chỉ có giá ngày (không bán combo) vẫn hiện ra trang công khai và có trong màn quản trị.
func TestAdminRoomWithoutComboPricesIsPublic(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	branchID, err := repo.FindBranchID(ctx, "ho-tay")
	if err != nil {
		t.Fatalf("FindBranchID() error = %v", err)
	}

	err = repo.Transact(ctx, func(txCtx context.Context) error {
		roomID, err := repo.InsertRoom(txCtx, branchID, newRoomInput("phong-khong-combo", "P.402"))
		if err != nil {
			return err
		}

		return repo.UpsertBasePrice(txCtx, roomID, 380000)
	})
	if err != nil {
		t.Fatalf("create room error = %v", err)
	}

	room, err := repo.GetRoom(ctx, "phong-khong-combo")
	if err != nil || room.Combos != (models.ComboPrices{}) {
		t.Fatalf("GetRoom(phong-khong-combo) = %+v, %v; muốn phòng công khai không có combo", room.Combos, err)
	}

	rooms, err := repo.ListAdminRooms(ctx)
	if err != nil {
		t.Fatalf("ListAdminRooms() error = %v", err)
	}
	if findAdminRoom(rooms, "phong-khong-combo") == nil {
		t.Fatal("ListAdminRooms() thiếu phòng chưa có giá combo")
	}
}

// Test này kiểm tra mã phòng trùng trong cùng cơ sở bị từ chối bằng ràng buộc của database.
func TestInsertRoomRejectsDuplicateCodeInSameBranch(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	branchID, err := repo.FindBranchID(ctx, "ho-tay")
	if err != nil {
		t.Fatalf("FindBranchID() error = %v", err)
	}

	// Mã P.201 đã có trong seed của cơ sở Hồ Tây.
	_, err = repo.InsertRoom(ctx, branchID, newRoomInput("phong-trung-ma", "P.201"))
	if !errors.Is(err, models.ErrConflict) {
		t.Fatalf("InsertRoom() error = %v, muốn ErrConflict", err)
	}
}

// Test này kiểm tra đổi giá chung chỉ sửa quy tắc của phòng đó, không tạo thêm quy tắc khi đã có.
func TestUpsertBasePriceUpdatesExistingRuleWithoutDuplicating(t *testing.T) {
	repo, pool := seededRooms(t)
	ctx := t.Context()

	roomID, err := repo.FindRoomID(ctx, "phong-ban-cong")
	if err != nil {
		t.Fatalf("FindRoomID() error = %v", err)
	}

	if err := repo.UpsertBasePrice(ctx, roomID, 500000); err != nil {
		t.Fatalf("UpsertBasePrice() error = %v", err)
	}

	var count int
	if err := pool.QueryRow(ctx,
		`SELECT count(*) FROM price_rules WHERE room_id = $1 AND kind = 'base' AND weekdays IS NULL AND priority = 0`,
		roomID).Scan(&count); err != nil {
		t.Fatalf("count base rules: %v", err)
	}
	if count != 1 {
		t.Fatalf("số quy tắc giá chung = %d, muốn 1", count)
	}

	rooms, err := repo.ListAdminRooms(ctx)
	if err != nil {
		t.Fatalf("ListAdminRooms() error = %v", err)
	}
	found := findAdminRoom(rooms, "phong-ban-cong")
	if found == nil || found.NightPriceVND != 500000 {
		t.Fatalf("giá đêm sau khi sửa = %+v, muốn 500000", found)
	}
}

// Test này kiểm tra database chặn giá combo không dương.
func TestDatabaseRejectsNonPositiveComboPrice(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	roomID, err := repo.FindRoomID(ctx, "phong-an")
	if err != nil {
		t.Fatalf("FindRoomID() error = %v", err)
	}

	prices := comboPrices()
	prices.ExtraHour = 0

	if err := repo.UpsertComboPrices(ctx, roomID, prices); err == nil {
		t.Fatal("UpsertComboPrices() với giá thêm giờ bằng 0 không báo lỗi, muốn database chặn")
	}
}

func comboPrices() models.ComboPrices {
	return models.ComboPrices{TwoHours: 390000, FourHours: 510000, SevenHours: 760000, Overnight: 810000, ExtraHour: 80000}
}

func findAdminRoom(rooms []models.AdminRoom, slug string) *models.AdminRoom {
	for i := range rooms {
		if rooms[i].Slug == slug {
			return &rooms[i]
		}
	}

	return nil
}

// Loại phòng lưu qua thêm và sửa; database chỉ nhận bốn loại.
func TestRoomTypeIsSavedAndLimitedByDatabase(t *testing.T) {
	repo, pool := seededRooms(t)
	ctx := t.Context()

	input := newRoomInput("phong-bon-tam", "P.301")
	input.RoomType = models.RoomFamilySkyVilla
	if err := repo.UpdateRoom(ctx, "phong-bon-tam", input); err != nil {
		t.Fatalf("UpdateRoom() error = %v", err)
	}

	room, err := repo.GetRoom(ctx, "phong-bon-tam")
	if err != nil || room.RoomType != models.RoomFamilySkyVilla {
		t.Fatalf("GetRoom() type = %q, %v; muốn %q", room.RoomType, err, models.RoomFamilySkyVilla)
	}

	if _, err := pool.Exec(ctx, "UPDATE rooms SET room_type = 'vip' WHERE slug = 'phong-bon-tam'"); err == nil {
		t.Error("database nhận loại phòng ngoài bốn loại")
	}
}
