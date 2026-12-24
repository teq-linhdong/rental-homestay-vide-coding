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

func i64(v int64) *int64 { return &v }

func validRoom() models.AdminRoomInput {
	return models.AdminRoomInput{
		Slug: "phong-moi", BranchSlug: "ho-tay", Code: "P.401", Name: "Phòng Mới",
		MaxGuests: 3, IncludedGuests: 2, ExtraGuestFeeVND: 100000, IsActive: true,
		NightPriceVND: 450000, HourFirstVND: i64(160000), HourNextVND: i64(60000),
	}
}

// Test này kiểm tra quy tắc nghiệp vụ trước khi có thao tác ghi nào: sai thì trả ErrInvalidInput và không chạm repository.
func TestCreateAdminRoomRejectsInvalidRulesBeforeWriting(t *testing.T) {
	cases := map[string]func(*models.AdminRoomInput){
		"thiếu tên phòng":               func(r *models.AdminRoomInput) { r.Name = "  " },
		"thiếu mã phòng":                func(r *models.AdminRoomInput) { r.Code = "" },
		"không có khách":                func(r *models.AdminRoomInput) { r.MaxGuests = 0 },
		"số khách đã gồm vượt sức chứa": func(r *models.AdminRoomInput) { r.IncludedGuests = 4 },
		"giá đêm bằng 0":                func(r *models.AdminRoomInput) { r.NightPriceVND = 0 },
		"phụ thu âm":                    func(r *models.AdminRoomInput) { r.ExtraGuestFeeVND = -1 },
		"chỉ có giá giờ đầu":            func(r *models.AdminRoomInput) { r.HourNextVND = nil },
		"chỉ có giá giờ tiếp theo":      func(r *models.AdminRoomInput) { r.HourFirstVND = nil },
		"giá giờ đầu âm":                func(r *models.AdminRoomInput) { r.HourFirstVND = i64(-5) },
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

func TestUpdateAdminRoomRejectsOneSidedHourlyPriceBeforeWriting(t *testing.T) {
	room := validRoom()
	room.HourNextVND = nil

	svc := service.NewRoomService(&fakeRooms{}, clock.System{})
	_, err := svc.UpdateAdminRoom(t.Context(), "phong-moi", room)
	if !errors.Is(err, models.ErrInvalidInput) {
		t.Fatalf("UpdateAdminRoom() error = %v, muốn ErrInvalidInput", err)
	}
}
