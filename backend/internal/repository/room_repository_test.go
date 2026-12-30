package repository_test

import (
	"errors"
	"os"
	"slices"
	"testing"

	"github.com/google/uuid"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"

	"happy-home/backend/internal/database"
	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository"
	"happy-home/backend/migrations"
)

// seededRooms mở Postgres thật, áp dụng migration rồi dữ liệu mẫu trong seed/dev.sql.
func seededRooms(t *testing.T) (repository.RoomRepository, *pgxpool.Pool) {
	t.Helper()

	ctx := t.Context()

	container, err := postgres.Run(ctx, "postgres:18-alpine", postgres.BasicWaitStrategies())
	testcontainers.CleanupContainer(t, container)

	if err != nil {
		t.Fatalf("start postgres: %v", err)
	}

	url, err := container.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		t.Fatalf("connection string: %v", err)
	}

	pool, err := database.Open(ctx, url)
	if err != nil {
		t.Fatalf("open database: %v", err)
	}
	t.Cleanup(pool.Close)

	if _, err := database.Migrate(ctx, pool, migrations.FS); err != nil {
		t.Fatalf("migrate: %v", err)
	}

	seed, err := os.ReadFile("../../seed/dev.sql")
	if err != nil {
		t.Fatalf("read seed: %v", err)
	}

	if _, err := pool.Exec(ctx, string(seed)); err != nil {
		t.Fatalf("apply seed: %v", err)
	}

	return repository.NewRoomRepository(pool, "https://img.test"), pool
}

func slugsOf(rooms []models.RoomSummary) []string {
	out := make([]string, 0, len(rooms))
	for _, room := range rooms {
		out = append(out, room.Slug)
	}

	return out
}

func TestListRoomsFiltersAndSortsAgainstPostgres(t *testing.T) {
	t.Parallel()

	rooms, _ := seededRooms(t)
	ctx := t.Context()

	below500 := int64(500000)
	upTo800 := int64(800001)
	above800 := int64(800001)

	tests := map[string]struct {
		filter models.RoomFilter
		want   []string
	}{
		"giá tăng dần, không lọc": {
			filter: models.RoomFilter{Sort: "gia-tang"},
			want:   []string{"phong-an", "phong-ban-cong", "phong-bon-tam", "phong-bon-tam-ho-tay", "phong-gia-dinh"},
		},
		"giá giảm dần": {
			filter: models.RoomFilter{Sort: "gia-giam"},
			want:   []string{"phong-gia-dinh", "phong-bon-tam-ho-tay", "phong-bon-tam", "phong-ban-cong", "phong-an"},
		},
		"rộng nhất trước, cùng diện tích thì giá thấp hơn trước": {
			filter: models.RoomFilter{Sort: "rong-nhat"},
			want:   []string{"phong-gia-dinh", "phong-bon-tam", "phong-bon-tam-ho-tay", "phong-ban-cong", "phong-an"},
		},
		"chỉ một cơ sở": {
			filter: models.RoomFilter{Sort: "gia-tang", BranchSlug: "ho-tay"},
			want:   []string{"phong-ban-cong", "phong-bon-tam-ho-tay", "phong-gia-dinh"},
		},
		"số khách tối thiểu": {
			filter: models.RoomFilter{Sort: "gia-tang", MinGuests: 4},
			want:   []string{"phong-bon-tam", "phong-bon-tam-ho-tay", "phong-gia-dinh"},
		},
		"phải có đủ mọi tiện nghi đã chọn": {
			filter: models.RoomFilter{Sort: "gia-tang", AmenitySlugs: []string{"bon-tam", "bep"}},
			want:   []string{"phong-bon-tam"},
		},
		"khoảng giá dưới 500.000": {
			filter: models.RoomFilter{Sort: "gia-tang", PriceMax: &below500},
			want:   []string{"phong-an", "phong-ban-cong"},
		},
		"khoảng giá từ 500.000 đến 800.000": {
			filter: models.RoomFilter{Sort: "gia-tang", PriceMin: &below500, PriceMax: &upTo800},
			want:   []string{"phong-bon-tam", "phong-bon-tam-ho-tay"},
		},
		"khoảng giá trên 800.000": {
			filter: models.RoomFilter{Sort: "gia-tang", PriceMin: &above800},
			want:   []string{"phong-gia-dinh"},
		},
	}

	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			total, err := rooms.CountRooms(ctx, test.filter)
			if err != nil {
				t.Fatalf("CountRooms() error = %v", err)
			}

			if total != len(test.want) {
				t.Errorf("CountRooms() = %d, want %d", total, len(test.want))
			}

			got, err := rooms.ListRooms(ctx, test.filter, 8, 0)
			if err != nil {
				t.Fatalf("ListRooms() error = %v", err)
			}

			if !slices.Equal(slugsOf(got), test.want) {
				t.Errorf("ListRooms() slugs = %v, want %v", slugsOf(got), test.want)
			}
		})
	}
}

func TestListRoomsPaginatesInSQL(t *testing.T) {
	t.Parallel()

	rooms, _ := seededRooms(t)
	ctx := t.Context()

	second, err := rooms.ListRooms(ctx, models.RoomFilter{Sort: "gia-tang"}, 2, 2)
	if err != nil {
		t.Fatalf("ListRooms(offset 2) error = %v", err)
	}

	if want := []string{"phong-bon-tam", "phong-bon-tam-ho-tay"}; !slices.Equal(slugsOf(second), want) {
		t.Errorf("trang 2 = %v, want %v", slugsOf(second), want)
	}
}

func TestListRoomsByRoomType(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	if _, err := pool.Exec(t.Context(), `UPDATE rooms SET room_type = CASE slug
		WHEN 'phong-bon-tam' THEN 'deluxe' WHEN 'phong-gia-dinh' THEN 'premium' ELSE room_type END`); err != nil {
		t.Fatalf("đổi loại phòng: %v", err)
	}

	filter := models.RoomFilter{Sort: "gia-tang", RoomTypes: []string{"deluxe", "premium"}}

	got, err := rooms.ListRooms(t.Context(), filter, 8, 0)
	if err != nil {
		t.Fatalf("ListRooms() error = %v", err)
	}

	slugs := make([]string, 0, len(got))
	for _, room := range got {
		slugs = append(slugs, room.Slug)
	}

	if want := []string{"phong-bon-tam", "phong-gia-dinh"}; !slices.Equal(slugs, want) {
		t.Errorf("phòng = %v, want %v", slugs, want)
	}

	total, err := rooms.CountRooms(t.Context(), filter)
	if err != nil {
		t.Fatalf("CountRooms() error = %v", err)
	}

	if total != 2 {
		t.Errorf("CountRooms() = %d, want 2", total)
	}
}

func TestListRoomsCarriesCoverAndHighlightAmenities(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	addRoomImages(t, pool)

	got, err := rooms.ListRooms(t.Context(), models.RoomFilter{Sort: "gia-tang"}, 8, 0)
	if err != nil {
		t.Fatalf("ListRooms() error = %v", err)
	}

	banCong := got[1]
	if banCong.Slug != "phong-ban-cong" {
		t.Fatalf("phòng thứ hai = %q, want phong-ban-cong", banCong.Slug)
	}

	if banCong.CoverImage == nil || banCong.CoverImage.URL != "https://example.com/rooms/ban-cong-1.jpg" {
		t.Errorf("CoverImage = %+v, want ảnh có sort_order nhỏ nhất", banCong.CoverImage)
	}

	if banCong.NightlyPriceFrom != 450000 || banCong.HourlyPriceFrom != 390000 {
		t.Errorf("giá từ = %d đêm, %d giờ; want 450000, 390000", banCong.NightlyPriceFrom, banCong.HourlyPriceFrom)
	}

	var highlights []string
	for _, amenity := range banCong.Amenities {
		highlights = append(highlights, amenity.Label)
	}

	if want := []string{"Ban công", "Bếp"}; !slices.Equal(highlights, want) {
		t.Errorf("tiện nghi nổi bật = %v, want %v", highlights, want)
	}
}

func TestGetRoomReturnsDetailAndHidesInactiveRooms(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	addRoomImages(t, pool)
	ctx := t.Context()

	detail, err := rooms.GetRoom(ctx, "phong-ban-cong")
	if err != nil {
		t.Fatalf("GetRoom() error = %v", err)
	}

	if want := []string{"Ban công", "Bếp", "Máy lạnh"}; !slices.Equal(detail.Features, want) {
		t.Errorf("Features = %v, want %v", detail.Features, want)
	}

	if len(detail.Images) != 2 {
		t.Errorf("Images = %d, want 2", len(detail.Images))
	}

	if detail.Combos != comboPrices() {
		t.Errorf("giá combo = %+v", detail.Combos)
	}

	if len(detail.PriceTiers) != 2 || detail.PriceTiers[1].Label != "Thứ 6, Chủ nhật" {
		t.Errorf("PriceTiers = %+v, want hai bậc giá theo thứ tự ưu tiên", detail.PriceTiers)
	}

	if detail.Branch.Location == nil || detail.Branch.Location.Lat != 21.0583 {
		t.Errorf("Branch.Location = %+v, want toạ độ của cơ sở", detail.Branch.Location)
	}

	if _, err := rooms.GetRoom(ctx, "phong-dang-an"); !errorsIsNotFound(err) {
		t.Errorf("GetRoom(phòng ẩn) error = %v, want models.ErrNotFound", err)
	}
}

func errorsIsNotFound(err error) bool {
	return errors.Is(err, models.ErrNotFound)
}

// addRoomImages chèn hai ảnh cho phòng Ban Công để kiểm tra ảnh bìa và danh sách ảnh.
// Dữ liệu mẫu không có ảnh, nên test tự thêm.
func addRoomImages(t *testing.T, pool *pgxpool.Pool) {
	t.Helper()

	_, err := pool.Exec(t.Context(), `
		INSERT INTO room_images (room_id, storage_key, alt, sort_order)
		SELECT id, v.url, v.alt, v.sort_order
		FROM rooms, (VALUES
			('https://example.com/rooms/ban-cong-1.jpg', 'Giường', 1),
			('https://example.com/rooms/ban-cong-2.jpg', 'Bếp', 2)
		) AS v(url, alt, sort_order)
		WHERE slug = 'phong-ban-cong'`)
	if err != nil {
		t.Fatalf("insert room images: %v", err)
	}
}

// Phòng chỉ có giá ngày vẫn hiện, nhưng không nằm trong kết quả tìm theo combo.
func TestRoomWithoutCombosIsListedOnlyForDayStays(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	if _, err := pool.Exec(ctx, `DELETE FROM room_combo_prices
		WHERE room_id = (SELECT id FROM rooms WHERE slug = 'phong-an')`); err != nil {
		t.Fatalf("delete combos: %v", err)
	}

	for name, test := range map[string]struct {
		filter models.RoomFilter
		listed bool
	}{
		"không lọc":     {models.RoomFilter{}, true},
		"tìm combo giờ": {models.RoomFilter{NeedsHourly: true}, false},
		"tìm combo đêm": {models.RoomFilter{NeedsOvernight: true}, false},
	} {
		got, err := rooms.ListRooms(ctx, test.filter, 20, 0)
		if err != nil {
			t.Fatalf("%s: ListRooms() error = %v", name, err)
		}

		if listed := slices.Contains(slugsOf(got), "phong-an"); listed != test.listed {
			t.Errorf("%s: listed = %v, want %v", name, listed, test.listed)
		}
	}

	detail, err := rooms.GetRoom(ctx, "phong-an")
	if err != nil {
		t.Fatalf("GetRoom() error = %v", err)
	}

	if detail.HourlyPriceFrom != 0 || detail.HourlyFromHours != 0 {
		t.Errorf("hourly from = %d/%d, want 0/0", detail.HourlyPriceFrom, detail.HourlyFromHours)
	}
}

func TestComboPricesKeepUnsoldCombosEmptyAndFeedBranchCombos(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	var roomID uuid.UUID
	if err := pool.QueryRow(ctx, "SELECT id FROM rooms WHERE slug = 'phong-an'").Scan(&roomID); err != nil {
		t.Fatalf("find room: %v", err)
	}

	prices := models.ComboPrices{ThreeHours: 610000, SixHours: 870000, ExtraHour: 90000}
	if err := rooms.UpsertComboPrices(ctx, roomID, prices); err != nil {
		t.Fatalf("UpsertComboPrices() error = %v", err)
	}

	got, err := rooms.GetComboPrices(ctx, roomID)
	if err != nil || got != prices {
		t.Fatalf("GetComboPrices() = %+v, %v; want %+v", got, err, prices)
	}

	branches, err := rooms.ListBranches(ctx)
	if err != nil {
		t.Fatalf("ListBranches() error = %v", err)
	}

	for _, branch := range branches {
		if branch.Slug != "hoan-kiem" {
			continue
		}

		// phong-bon-tam bán 2h, 4h, 7h, đêm; phong-an vừa đổi sang 3h, 6h.
		if want := []string{"2h", "3h", "4h", "6h", "7h", "overnight"}; !slices.Equal(branch.Combos, want) {
			t.Errorf("Combos = %v, want %v", branch.Combos, want)
		}
	}

	_, err = pool.Exec(ctx, "UPDATE room_combo_prices SET extra_hour_vnd = NULL WHERE room_id = $1", roomID)
	if err == nil {
		t.Error("database nhận combo giờ mà thiếu giá thêm giờ")
	}
}

func TestListFeaturedRoomsReturnsAtMostSixInDisplayOrder(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	// Thêm đủ phòng nổi bật để vượt giới hạn, mỗi phòng có giá gốc như một phòng mẫu.
	_, err := pool.Exec(ctx, `
		WITH added AS (
			INSERT INTO rooms (id, branch_id, slug, code, name, max_guests, included_guests, is_featured, sort_order)
			SELECT uuidv7(), r.branch_id, 'noi-bat-' || n, 'NB.' || n, 'Nổi bật ' || n, 2, 2, true, 100 + n
			FROM rooms r CROSS JOIN generate_series(1, 7) AS n
			WHERE r.slug = 'phong-an'
			RETURNING id
		)
		INSERT INTO price_rules (room_id, kind, night_vnd)
		SELECT id, 'base', 400000 FROM added`)
	if err != nil {
		t.Fatalf("add featured rooms: %v", err)
	}

	_, err = pool.Exec(ctx, `UPDATE rooms SET is_featured = true, sort_order = 0 WHERE slug = 'phong-an'`)
	if err != nil {
		t.Fatalf("feature first room: %v", err)
	}

	got, err := rooms.ListFeaturedRooms(ctx)
	if err != nil {
		t.Fatalf("ListFeaturedRooms() error = %v", err)
	}

	if len(got) != 6 {
		t.Fatalf("ListFeaturedRooms() returned %d rooms, want 6", len(got))
	}

	if got[0].Slug != "phong-an" {
		t.Errorf("first room = %q, want %q", got[0].Slug, "phong-an")
	}
}
