package repository_test

import (
	"context"
	"errors"
	"testing"

	"happy-home/backend/internal/models"
)

func i64ptr(v int64) *int64 { return &v }

func newRoomInput(slug, code string) models.AdminRoomInput {
	return models.AdminRoomInput{
		Slug: slug, Code: code, Name: "Phòng " + code, Description: "Mô tả",
		MaxGuests: 2, IncludedGuests: 2, ExtraGuestFeeVND: 0, IsActive: true,
		NightPriceVND: 400000, HourFirstVND: i64ptr(150000), HourNextVND: i64ptr(60000),
	}
}

// Test này kiểm tra phòng mới có giá chung và hiện ra trang công khai khi có giá giờ.
func TestAdminRoomWithHourlyPriceIsPublicAndCarriesBasePrice(t *testing.T) {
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

		return repo.UpsertBasePrice(txCtx, roomID, 400000, i64ptr(150000), i64ptr(60000))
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
	if found == nil || found.NightPriceVND != 400000 || found.HourFirstVND == nil || *found.HourFirstVND != 150000 {
		t.Fatalf("ListAdminRooms() phòng mới = %+v, muốn giá đêm 400000 và giờ đầu 150000", found)
	}
}

// Test này kiểm tra phòng không có giá giờ không hiện ra trang công khai, nhưng vẫn có trong màn quản trị.
func TestAdminRoomWithoutHourlyPriceStaysOutOfPublicList(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	branchID, err := repo.FindBranchID(ctx, "ho-tay")
	if err != nil {
		t.Fatalf("FindBranchID() error = %v", err)
	}

	err = repo.Transact(ctx, func(txCtx context.Context) error {
		roomID, err := repo.InsertRoom(txCtx, branchID, newRoomInput("phong-khong-gio", "P.402"))
		if err != nil {
			return err
		}

		return repo.UpsertBasePrice(txCtx, roomID, 380000, nil, nil)
	})
	if err != nil {
		t.Fatalf("create room error = %v", err)
	}

	if _, err := repo.GetRoom(ctx, "phong-khong-gio"); !errors.Is(err, models.ErrNotFound) {
		t.Fatalf("GetRoom(phong-khong-gio) error = %v, muốn ErrNotFound vì chưa có giá giờ", err)
	}

	rooms, err := repo.ListAdminRooms(ctx)
	if err != nil {
		t.Fatalf("ListAdminRooms() error = %v", err)
	}
	if findAdminRoom(rooms, "phong-khong-gio") == nil {
		t.Fatal("ListAdminRooms() thiếu phòng chưa có giá giờ")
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

	if err := repo.UpsertBasePrice(ctx, roomID, 500000, i64ptr(170000), i64ptr(65000)); err != nil {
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

// Test này kiểm tra database chặn giá giờ chỉ có một trong hai mức.
func TestDatabaseRejectsSingleHourlyPrice(t *testing.T) {
	repo, _ := seededRooms(t)
	ctx := t.Context()

	roomID, err := repo.FindRoomID(ctx, "phong-an")
	if err != nil {
		t.Fatalf("FindRoomID() error = %v", err)
	}

	err = repo.UpsertBasePrice(ctx, roomID, 380000, i64ptr(130000), nil)
	if err == nil {
		t.Fatal("UpsertBasePrice() với chỉ giá giờ đầu không báo lỗi, muốn database chặn")
	}
}

func findAdminRoom(rooms []models.AdminRoom, slug string) *models.AdminRoom {
	for i := range rooms {
		if rooms[i].Slug == slug {
			return &rooms[i]
		}
	}

	return nil
}
