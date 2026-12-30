package repository_test

import (
	"io/fs"
	"os"
	"slices"
	"testing"
	"testing/fstest"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"

	"happy-home/backend/internal/database"
	"happy-home/backend/migrations"
)

// migrationsBefore trả về các migration đứng trước file name.
func migrationsBefore(t *testing.T, name string) fs.FS {
	t.Helper()

	files, err := fs.Glob(migrations.FS, "*.sql")
	if err != nil {
		t.Fatalf("list migrations: %v", err)
	}

	before := fstest.MapFS{}
	for _, file := range files {
		if file >= name {
			continue
		}

		data, err := fs.ReadFile(migrations.FS, file)
		if err != nil {
			t.Fatalf("read %s: %v", file, err)
		}
		before[file] = &fstest.MapFile{Data: data}
	}

	return before
}

// roomLinks liệt kê mọi dòng trỏ tới phòng theo slug, để so trước và sau khi đổi kiểu ID.
func roomLinks(t *testing.T, pool *pgxpool.Pool) []string {
	t.Helper()

	rows, err := pool.Query(t.Context(), `
		SELECT concat_ws('|', link.source, r.slug, link.detail)
		FROM (
			SELECT 'image' AS source, room_id, storage_key AS detail FROM room_images
			UNION ALL SELECT 'amenity', room_id, amenity_id::text FROM room_amenities
			UNION ALL SELECT 'price', room_id, id::text FROM price_rules
			UNION ALL SELECT 'combo', room_id, overnight_vnd::text FROM room_combo_prices
			UNION ALL SELECT 'booking', room_id, code FROM bookings
			UNION ALL SELECT 'occupancy', room_id, start_at::text FROM room_occupancies
		) link
		LEFT JOIN rooms r ON r.id = link.room_id
		ORDER BY 1`)
	if err != nil {
		t.Fatalf("query room links: %v", err)
	}
	defer rows.Close()

	var links []string
	for rows.Next() {
		var link string
		if err := rows.Scan(&link); err != nil {
			t.Fatalf("scan room link: %v", err)
		}
		links = append(links, link)
	}
	if err := rows.Err(); err != nil {
		t.Fatalf("read room links: %v", err)
	}

	return links
}

func roomSlugsByID(t *testing.T, pool *pgxpool.Pool) []string {
	t.Helper()

	var slugs []string
	if err := pool.QueryRow(t.Context(), "SELECT array_agg(slug ORDER BY id) FROM rooms").Scan(&slugs); err != nil {
		t.Fatalf("list rooms: %v", err)
	}

	return slugs
}

func TestRoomUUIDMigrationKeepsDataUpAndDown(t *testing.T) {
	t.Parallel()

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

	if _, err := database.Migrate(ctx, pool, migrationsBefore(t, "00008_room_uuid_id.sql")); err != nil {
		t.Fatalf("migrate to bigint schema: %v", err)
	}

	seed, err := os.ReadFile("../../seed/dev.sql")
	if err != nil {
		t.Fatalf("read seed: %v", err)
	}
	if _, err := pool.Exec(ctx, string(seed)); err != nil {
		t.Fatalf("apply seed: %v", err)
	}

	if _, err := pool.Exec(ctx, `
		INSERT INTO room_images (room_id, storage_key) SELECT id, 'rooms/' || slug || '/a.jpg' FROM rooms;
		INSERT INTO bookings (code, room_id, stay_kind, booking_date, check_in, check_out, start_at, end_at, guests,
			customer_name, customer_phone, customer_email, total_vnd, status, idempotency_key)
		SELECT 'HH-ABC123', id, 'night', '2027-01-01', '2027-01-01', '2027-01-02',
			'2027-01-01 14:00+07', '2027-01-02 12:00+07', 1, 'Khách', '0900000000', 'khach@example.test', 1,
			'confirmed', 'migration-test'
		FROM rooms ORDER BY id LIMIT 1;
		INSERT INTO room_occupancies (room_id, booking_id, start_at, end_at)
		SELECT room_id, id, start_at, end_at FROM bookings;`); err != nil {
		t.Fatalf("add rows: %v", err)
	}

	links, order := roomLinks(t, pool), roomSlugsByID(t, pool)

	if _, err := database.Migrate(ctx, pool, migrations.FS); err != nil {
		t.Fatalf("migrate to uuid: %v", err)
	}

	if got := roomLinks(t, pool); !slices.Equal(got, links) {
		t.Errorf("sau khi lên uuid, liên kết = %v, muốn %v", got, links)
	}
	if got := roomSlugsByID(t, pool); !slices.Equal(got, order) {
		t.Errorf("thứ tự theo id = %v, muốn %v", got, order)
	}

	var notV7 int
	if err := pool.QueryRow(ctx, "SELECT count(*) FROM rooms WHERE uuid_extract_version(id) IS DISTINCT FROM 7").
		Scan(&notV7); err != nil || notV7 != 0 {
		t.Errorf("phòng không phải UUIDv7 = %d, %v; muốn 0", notV7, err)
	}

	db := stdlib.OpenDBFromPool(pool)
	t.Cleanup(func() { _ = db.Close() })

	provider, err := goose.NewProvider(goose.DialectPostgres, db, migrations.FS)
	if err != nil {
		t.Fatalf("load migrations: %v", err)
	}
	if _, err := provider.DownTo(ctx, 7); err != nil {
		t.Fatalf("migrate down: %v", err)
	}

	if got := roomLinks(t, pool); !slices.Equal(got, links) {
		t.Errorf("sau khi hạ về bigint, liên kết = %v, muốn %v", got, links)
	}

	// Cột định danh phải cấp được số mới, không đụng số đã có.
	if _, err := pool.Exec(ctx, `
		INSERT INTO rooms (branch_id, slug, code, name, max_guests, included_guests)
		SELECT branch_id, 'phong-sau-khi-ha', 'X.1', 'X', 1, 1 FROM rooms LIMIT 1`); err != nil {
		t.Errorf("thêm phòng sau khi hạ migration: %v", err)
	}
}
