package service_test

import (
	"errors"
	"testing"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// errUnexpectedRepoCall báo rằng nghiệp vụ đã gọi repository khi lẽ ra phải dừng ở kiểm tra đầu vào.
var errUnexpectedRepoCall = errors.New("unexpected repository call")

func validRoom() models.AdminRoomInput {
	return models.AdminRoomInput{
		Slug: "phong-moi", BranchSlug: "ho-tay", Code: "P.401", RoomType: models.RoomStandard, Name: "Phòng Mới",
		MaxGuests: 3, IncludedGuests: 2, ExtraGuestFeeVND: 100000, IsActive: true,
		NightPriceVND: 450000, Combos: samplePrices(),
	}
}

// Test này kiểm tra quy tắc nghiệp vụ trước khi có thao tác ghi nào: sai thì trả ErrInvalidInput và không chạm repository.
func TestCreateAdminRoomRejectsInvalidRulesBeforeWriting(t *testing.T) {
	cases := map[string]func(*models.AdminRoomInput){
		"thiếu tên phòng":               func(r *models.AdminRoomInput) { r.Name = "  " },
		"loại phòng lạ":                 func(r *models.AdminRoomInput) { r.RoomType = "vip" },
		"thiếu mã phòng":                func(r *models.AdminRoomInput) { r.Code = "" },
		"không có khách":                func(r *models.AdminRoomInput) { r.MaxGuests = 0 },
		"số khách đã gồm vượt sức chứa": func(r *models.AdminRoomInput) { r.IncludedGuests = 4 },
		"giá đêm bằng 0":                func(r *models.AdminRoomInput) { r.NightPriceVND = 0 },
		"phụ thu âm":                    func(r *models.AdminRoomInput) { r.ExtraGuestFeeVND = -1 },
		"chỉ có combo 7h": func(r *models.AdminRoomInput) {
			r.Combos = models.ComboPrices{SevenHours: 760000, ExtraHour: 80000}
		},
		"giá combo đêm âm":   func(r *models.AdminRoomInput) { r.Combos.Overnight = -5 },
		"thiếu giá thêm giờ": func(r *models.AdminRoomInput) { r.Combos.ExtraHour = 0 },
	}

	for name, mutate := range cases {
		t.Run(name, func(t *testing.T) {
			room := validRoom()
			mutate(&room)

			svc := service.NewRoomService(&fakeRooms{}, clock.System{})
			_, err := svc.CreateAdminRoom(t.Context(), room)
			if !errors.Is(err, models.ErrInvalidInput) {
				t.Fatalf("CreateAdminRoom() error = %v, muốn ErrInvalidInput", err)
			}
		})
	}
}

func TestUpdateAdminRoomRejectsHourlyComboWithoutExtraHourBeforeWriting(t *testing.T) {
	room := validRoom()
	room.Combos = models.ComboPrices{ThreeHours: 610000}

	svc := service.NewRoomService(&fakeRooms{}, clock.System{})
	_, err := svc.UpdateAdminRoom(t.Context(), "phong-moi", room)
	if !errors.Is(err, models.ErrInvalidInput) {
		t.Fatalf("UpdateAdminRoom() error = %v, muốn ErrInvalidInput", err)
	}
}
