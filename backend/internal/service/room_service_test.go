package service_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"

	"happy-home/backend/internal/clock"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/service"
)

// testRoomID là ID phòng cố định mà các repository giả trả về.
func testRoomID() uuid.UUID { return uuid.MustParse("019b7000-0000-7000-8000-000000000001") }

// fakeRooms ghi lại bộ lọc service gửi xuống và trả dữ liệu cố định.
type fakeRooms struct {
	total     int
	rooms     []models.RoomSummary
	lastLimit int
	lastOff   int
	lastPrice models.RoomFilter
	settings  map[string]string
	room      models.RoomDetail
	roomErr   error
	rules     []models.PriceRule
	occupancy []models.Occupancy
}

func (f *fakeRooms) ListBranches(context.Context) ([]models.Branch, error)   { return nil, nil }
func (f *fakeRooms) ListAmenities(context.Context) ([]models.Amenity, error) { return nil, nil }
func (f *fakeRooms) ListFeaturedRooms(context.Context) ([]models.RoomSummary, error) {
	return nil, nil
}

func (f *fakeRooms) CountRooms(_ context.Context, filter models.RoomFilter) (int, error) {
	f.lastPrice = filter

	return f.total, nil
}

func (f *fakeRooms) ListRooms(_ context.Context, filter models.RoomFilter, limit, offset int) ([]models.RoomSummary, error) {
	f.lastPrice = filter
	f.lastLimit = limit
	f.lastOff = offset

	return f.rooms, nil
}

func (f *fakeRooms) GetRoom(context.Context, string) (models.RoomDetail, error) {
	return f.room, f.roomErr
}

func (f *fakeRooms) FindPublicRoomID(context.Context, string) (uuid.UUID, error) {
	return testRoomID(), nil
}

func (f *fakeRooms) ListPriceRules(context.Context, uuid.UUID) ([]models.PriceRule, error) {
	return f.rules, nil
}

func (f *fakeRooms) ListActiveOccupancies(context.Context, uuid.UUID, time.Time, time.Time) ([]models.Occupancy, error) {
	return f.occupancy, nil
}

func (f *fakeRooms) ListSettings(context.Context) (map[string]string, error) {
	return f.settings, nil
}

func TestListRoomsTranslatesPriceRanges(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		rangeName string
		wantMin   *int64
		wantMax   *int64
	}{
		"không chọn giá":         {"", nil, nil},
		"dưới 500.000":           {"duoi-500", nil, ptr(500000)},
		"từ 500.000 đến 800.000": {"500-800", ptr(500000), ptr(800001)},
		"trên 800.000":           {"tren-800", ptr(800001), nil},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			repo := &fakeRooms{total: 0}
			svc := service.NewRoomService(repo, testClock())

			if _, err := svc.ListRooms(t.Context(), models.RoomQuery{Page: 1, PriceRange: test.rangeName}); err != nil {
				t.Fatalf("ListRooms() error = %v", err)
			}

			assertPtr(t, "PriceMin", repo.lastPrice.PriceMin, test.wantMin)
			assertPtr(t, "PriceMax", repo.lastPrice.PriceMax, test.wantMax)
		})
	}
}

func TestListRoomsClampsPageAndDefaultsSort(t *testing.T) {
	t.Parallel()

	tests := map[string]struct {
		page, total int
		wantPage    int
		wantOffset  int
	}{
		"trang đầu": {page: 1, total: 20, wantPage: 1, wantOffset: 0},
		"trang vượt quá được kẹp về cuối":   {page: 9, total: 20, wantPage: 3, wantOffset: 16},
		"không có phòng nào vẫn là trang 1": {page: 4, total: 0, wantPage: 1, wantOffset: 0},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			repo := &fakeRooms{total: test.total}
			svc := service.NewRoomService(repo, testClock())

			got, err := svc.ListRooms(t.Context(), models.RoomQuery{Page: test.page})
			if err != nil {
				t.Fatalf("ListRooms() error = %v", err)
			}

			if got.Page != test.wantPage || repo.lastOff != test.wantOffset || repo.lastLimit != 8 {
				t.Errorf("page = %d, offset = %d, limit = %d; want %d, %d, 8",
					got.Page, repo.lastOff, repo.lastLimit, test.wantPage, test.wantOffset)
			}

			if repo.lastPrice.Sort != "gia-tang" {
				t.Errorf("Sort = %q, want gia-tang khi bỏ trống", repo.lastPrice.Sort)
			}
		})
	}
}

func TestListRoomsRejectsInvalidInput(t *testing.T) {
	t.Parallel()

	tests := map[string]models.RoomQuery{
		"sắp xếp không có trong danh sách":    {Page: 1, Sort: "ten-a-z"},
		"khoảng giá không có trong danh sách": {Page: 1, PriceRange: "5-6"},
		"số khách ngoài 1 đến 6":              {Page: 1, MinGuests: 9},
		"trang nhỏ hơn 1":                     {Page: 0},
	}

	for name, query := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			_, err := service.NewRoomService(&fakeRooms{}, testClock()).ListRooms(t.Context(), query)
			if !errors.Is(err, models.ErrInvalidInput) {
				t.Errorf("ListRooms() error = %v, want models.ErrInvalidInput", err)
			}
		})
	}
}

func TestGetRoomFillsHoursAndCheckTimesFromSettings(t *testing.T) {
	t.Parallel()

	repo := &fakeRooms{
		settings: map[string]string{
			"hourly_open_hour":  "8",
			"hourly_close_hour": "22",
			"hourly_min_hours":  "2",
			"check_in_hour":     "14",
			"check_out_hour":    "12",
		},
		room: models.RoomDetail{Slug: "phong-ban-cong"},
	}

	got, err := service.NewRoomService(repo, testClock()).GetRoom(t.Context(), "phong-ban-cong")
	if err != nil {
		t.Fatalf("GetRoom() error = %v", err)
	}

	if got.CheckInTime != "14:00" || got.CheckOutTime != "12:00" {
		t.Errorf("giờ nhận/trả = %q/%q, want 14:00/12:00", got.CheckInTime, got.CheckOutTime)
	}

	if got.Hourly.OpenHour != 8 || got.Hourly.CloseHour != 22 || got.Hourly.MinHours != 2 {
		t.Errorf("Hourly = %+v, want khung 8 đến 22, tối thiểu 2 giờ", got.Hourly)
	}
}

func TestGetRoomPassesNotFoundThrough(t *testing.T) {
	t.Parallel()

	repo := &fakeRooms{roomErr: models.ErrNotFound}

	_, err := service.NewRoomService(repo, testClock()).GetRoom(t.Context(), "phong-dang-an")
	if !errors.Is(err, models.ErrNotFound) {
		t.Errorf("GetRoom() error = %v, want models.ErrNotFound", err)
	}
}

func ptr(v int64) *int64 { return &v }

func assertPtr(t *testing.T, name string, got, want *int64) {
	t.Helper()

	switch {
	case got == nil && want == nil:
	case got == nil || want == nil || *got != *want:
		t.Errorf("%s = %v, want %v", name, deref(got), deref(want))
	}
}

func deref(v *int64) any {
	if v == nil {
		return nil
	}

	return *v
}

func testClock() clock.Clock {
	return clock.NewFixed(time.Date(2026, 12, 23, 9, 0, 0, 0, time.UTC))
}

// Phòng đã kín trong khoảng khách chọn vẫn được liệt kê nhưng không có giá: ListRooms không báo giá (vì báo giá
// của phòng kín trả lỗi conflict và làm hỏng cả trang), chỉ báo số đêm và đánh dấu không còn trống.
func TestListRoomsDoesNotPriceBookedRooms(t *testing.T) {
	t.Parallel()

	repo := &fakeRooms{
		total: 26,
		rooms: []models.RoomSummary{{Slug: "phong-ban-cong", Booked: true}},
		settings: map[string]string{
			"hourly_open_hour": "8", "hourly_close_hour": "22", "hourly_min_hours": "2",
			"check_in_hour": "14", "check_out_hour": "12",
		},
	}
	svc := service.NewRoomService(repo, testClock())

	checkIn := time.Date(2099, time.December, 20, 0, 0, 0, 0, time.UTC)
	checkOut := checkIn.AddDate(0, 0, 2)

	got, err := svc.ListRooms(t.Context(), models.RoomQuery{
		Page: 1,
		Stay: &models.QuoteRequest{Kind: models.StayNight, CheckIn: checkIn, CheckOut: checkOut},
	})
	if err != nil {
		t.Fatalf("ListRooms() error = %v; phòng kín không được làm lỗi cả trang", err)
	}

	if len(got.Items) != 1 || got.Items[0].Stay == nil {
		t.Fatalf("items = %+v, want một phòng kín có khoảng chọn", got.Items)
	}

	stay := got.Items[0].Stay
	if stay.Available || stay.Nights != 2 || stay.Total != 0 {
		t.Errorf("stay = %+v, want kín, 2 đêm, không có giá", stay)
	}
}

// Các hàm quản trị không dùng trong test báo cáo; test quản trị dùng fake riêng.
func (f *fakeRooms) Transact(context.Context, func(context.Context) error) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) ListAdminBranches(context.Context) ([]models.AdminBranch, error) {
	return nil, errUnexpectedRepoCall
}

func (f *fakeRooms) InsertBranch(context.Context, models.AdminBranchInput) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) UpdateBranch(context.Context, string, models.AdminBranchInput) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) FindBranchID(context.Context, string) (int64, error) {
	return 0, errUnexpectedRepoCall
}

func (f *fakeRooms) ListAdminRooms(context.Context) ([]models.AdminRoom, error) {
	return nil, errUnexpectedRepoCall
}

func (f *fakeRooms) InsertRoom(context.Context, int64, models.AdminRoomInput) (uuid.UUID, error) {
	return uuid.Nil, errUnexpectedRepoCall
}

func (f *fakeRooms) UpdateRoom(context.Context, string, models.AdminRoomInput) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) FindRoomID(context.Context, string) (uuid.UUID, error) {
	return uuid.Nil, errUnexpectedRepoCall
}

func (f *fakeRooms) UpsertBasePrice(context.Context, uuid.UUID, int64) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) UpsertComboPrices(context.Context, uuid.UUID, models.ComboPrices) error {
	return errUnexpectedRepoCall
}

func (f *fakeRooms) GetComboPrices(context.Context, uuid.UUID) (models.ComboPrices, error) {
	return samplePrices(), nil
}

func samplePrices() models.ComboPrices {
	return models.ComboPrices{TwoHours: 390000, FourHours: 510000, SevenHours: 760000, Overnight: 810000, ExtraHour: 80000}
}

// Tìm combo mà chưa chọn ngày vẫn lọc theo phòng bán kiểu combo đó.
func TestListRoomsFiltersByComboKindWithoutDate(t *testing.T) {
	t.Parallel()

	for kind, want := range map[string]struct{ hourly, overnight bool }{
		"":                   {},
		models.StayHour:      {hourly: true},
		models.StayOvernight: {overnight: true},
	} {
		repo := &fakeRooms{total: 1}
		svc := service.NewRoomService(repo, testClock())

		if _, err := svc.ListRooms(t.Context(), models.RoomQuery{Page: 1, Kind: kind}); err != nil {
			t.Fatalf("kind %q: ListRooms() error = %v", kind, err)
		}

		got := repo.lastPrice
		if got.NeedsHourly != want.hourly || got.NeedsOvernight != want.overnight || got.FreeFrom != nil {
			t.Errorf("kind %q: filter = %+v, want hourly=%v overnight=%v", kind, got, want.hourly, want.overnight)
		}
	}
}
