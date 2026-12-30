package repository_test

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// exclusionViolation là mã lỗi Postgres khi vi phạm exclusion constraint.
const exclusionViolation = "23P01"

// vietnam() trả về múi giờ Việt Nam (+07), cùng quy ước với service.
func vietnam() *time.Location {
	return time.FixedZone("Asia/Ho_Chi_Minh", 7*60*60)
}

// span là một khoảng chiếm lịch [start, end) theo giờ Việt Nam.
type span struct {
	start, end time.Time
}

func local(y int, m time.Month, d, h int) time.Time {
	return time.Date(y, m, d, h, 0, 0, 0, vietnam())
}

// insertOccupancy chèn một khoảng chiếm lịch cho phòng Ban Công và trả về lỗi của database.
func insertOccupancy(ctx context.Context, pool *pgxpool.Pool, s span, active bool) error {
	_, err := pool.Exec(ctx, `
		INSERT INTO room_occupancies (room_id, block_reason, start_at, end_at, active)
		VALUES ((SELECT id FROM rooms WHERE slug = 'phong-ban-cong'), 'test', $1, $2, $3)`,
		s.start, s.end, active)

	return err
}

func isExclusionViolation(err error) bool {
	var pgErr *pgconn.PgError

	return errors.As(err, &pgErr) && pgErr.Code == exclusionViolation
}

func mustInsert(t *testing.T, pool *pgxpool.Pool, s span) {
	t.Helper()

	if err := insertOccupancy(t.Context(), pool, s, true); err != nil {
		t.Fatalf("insert %v - %v: %v", s.start, s.end, err)
	}
}

func TestSimultaneousOverlappingBookingsOnlyOneSucceeds(t *testing.T) {
	t.Parallel()

	_, pool := seededRooms(t)
	ctx := t.Context()

	stay := span{local(2026, time.December, 24, 14), local(2026, time.December, 26, 12)}

	const requests = 2

	var (
		wg      sync.WaitGroup
		start   = make(chan struct{})
		mu      sync.Mutex
		results []error
	)

	for range requests {
		wg.Add(1)

		go func() {
			defer wg.Done()

			<-start

			err := insertOccupancy(ctx, pool, stay, true)

			mu.Lock()
			results = append(results, err)
			mu.Unlock()
		}()
	}

	close(start)
	wg.Wait()

	succeeded := 0

	for _, err := range results {
		if err == nil {
			succeeded++

			continue
		}

		if !isExclusionViolation(err) {
			t.Errorf("lỗi không phải lỗi trùng lịch: %v", err)
		}
	}

	if succeeded != 1 {
		t.Errorf("số yêu cầu thành công = %d, want đúng 1", succeeded)
	}
}

func TestBackToBackBookingsAreAccepted(t *testing.T) {
	t.Parallel()

	_, pool := seededRooms(t)

	// Khách A ở đến 12:00 ngày 26; đơn giờ 12:00 đến 14:00 cùng ngày và khách B nhận từ 14:00 ngày 26 đều vừa khít.
	mustInsert(t, pool, span{local(2026, time.December, 24, 14), local(2026, time.December, 26, 12)})
	mustInsert(t, pool, span{local(2026, time.December, 26, 12), local(2026, time.December, 26, 14)})
	mustInsert(t, pool, span{local(2026, time.December, 26, 14), local(2026, time.December, 28, 12)})
}

func TestOverlapsAreRejected(t *testing.T) {
	t.Parallel()

	_, pool := seededRooms(t)
	ctx := t.Context()

	mustInsert(t, pool, span{local(2026, time.December, 24, 14), local(2026, time.December, 26, 12)})

	tests := map[string]span{
		"đơn giờ đè lên giờ đang ở":  {local(2026, time.December, 26, 11), local(2026, time.December, 26, 13)},
		"đơn đêm đè lên đêm đã kín":  {local(2026, time.December, 25, 14), local(2026, time.December, 27, 12)},
		"đơn bọc trọn khoảng đã kín": {local(2026, time.December, 23, 14), local(2026, time.December, 27, 12)},
	}

	for name, s := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			err := insertOccupancy(ctx, pool, s, true)
			if !isExclusionViolation(err) {
				t.Errorf("insert error = %v, want lỗi trùng lịch", err)
			}
		})
	}
}

func TestBookingsAcrossMonthAndYearDoNotConflict(t *testing.T) {
	t.Parallel()

	_, pool := seededRooms(t)

	mustInsert(t, pool, span{local(2026, time.December, 31, 14), local(2027, time.January, 2, 12)})
	mustInsert(t, pool, span{local(2027, time.January, 2, 14), local(2027, time.January, 4, 12)})
}

func TestInactiveOccupancyDoesNotBlock(t *testing.T) {
	t.Parallel()

	_, pool := seededRooms(t)
	ctx := t.Context()

	stay := span{local(2026, time.December, 24, 14), local(2026, time.December, 26, 12)}

	if err := insertOccupancy(ctx, pool, stay, false); err != nil {
		t.Fatalf("insert inactive: %v", err)
	}

	mustInsert(t, pool, stay)
}

func TestListActiveOccupanciesReturnsOnlyActiveOverlaps(t *testing.T) {
	t.Parallel()

	rooms, pool := seededRooms(t)
	ctx := t.Context()

	mustInsert(t, pool, span{local(2026, time.December, 24, 14), local(2026, time.December, 26, 12)})
	if err := insertOccupancy(ctx, pool, span{local(2026, time.December, 24, 9), local(2026, time.December, 24, 10)}, false); err != nil {
		t.Fatalf("insert inactive: %v", err)
	}
	mustInsert(t, pool, span{local(2027, time.February, 1, 14), local(2027, time.February, 3, 12)})

	var roomID uuid.UUID
	if err := pool.QueryRow(ctx, "SELECT id FROM rooms WHERE slug = 'phong-ban-cong'").Scan(&roomID); err != nil {
		t.Fatalf("room id: %v", err)
	}

	got, err := rooms.ListActiveOccupancies(ctx, roomID,
		local(2026, time.December, 23, 0), local(2026, time.December, 30, 0))
	if err != nil {
		t.Fatalf("ListActiveOccupancies() error = %v", err)
	}

	if len(got) != 1 {
		t.Fatalf("ListActiveOccupancies() = %d khoảng, want 1 (bỏ khoảng đã tắt và khoảng ngoài cửa sổ)", len(got))
	}
}
