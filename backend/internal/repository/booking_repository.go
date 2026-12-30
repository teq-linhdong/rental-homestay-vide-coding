package repository

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"time"

	"github.com/google/uuid"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository/db"
)

// Mã lỗi Postgres: vi phạm exclusion constraint (trùng lịch) và vi phạm unique (trùng khóa).
const (
	pgExclusionViolation = "23P01"
	pgUniqueViolation    = "23505"
)

type connKey struct{}

type bookingRepository struct {
	pool   *pgxpool.Pool
	runner TxRunner
}

// NewBookingRepository tạo BookingRepository từ pool.
func NewBookingRepository(pool *pgxpool.Pool) BookingRepository {
	return &bookingRepository{pool: pool, runner: NewTxRunner(pool)}
}

// queries trả truy vấn chạy trên giao dịch hiện tại nếu có, không thì chạy trên pool.
func (r *bookingRepository) queries(ctx context.Context) *db.Queries {
	if conn, ok := ctx.Value(connKey{}).(DBTX); ok {
		return db.New(conn)
	}

	return db.New(r.pool)
}

func (r *bookingRepository) Transact(ctx context.Context, fn func(ctx context.Context) error) error {
	return r.runner.RunInTx(ctx, func(txCtx context.Context, conn DBTX) error {
		return fn(context.WithValue(txCtx, connKey{}, conn))
	})
}

func (r *bookingRepository) LockKeys(ctx context.Context, keys ...string) error {
	for _, key := range keys {
		if err := r.queries(ctx).LockBookingKey(ctx, key); err != nil {
			return fmt.Errorf("lock %s: %w", key, err)
		}
	}

	return nil
}

func (r *bookingRepository) ListOverdueHolds(ctx context.Context, now time.Time) ([]models.Booking, error) {
	rows, err := r.queries(ctx).ListOverdueHoldsForUpdate(ctx, pgTime(now))
	if err != nil {
		return nil, fmt.Errorf("list overdue holds: %w", err)
	}

	bookings := make([]models.Booking, 0, len(rows))
	for _, row := range rows {
		bookings = append(bookings, bookingFromRow(db.FindBookingByIdempotencyKeyRow(row)))
	}

	return bookings, nil
}

func (r *bookingRepository) ExpireOverdueHolds(ctx context.Context, now time.Time) error {
	if err := r.queries(ctx).ExpireOverdueHolds(ctx, pgTime(now)); err != nil {
		return fmt.Errorf("expire overdue holds: %w", err)
	}

	return nil
}

func (r *bookingRepository) FindBookingByIdempotencyKey(ctx context.Context, key string) (models.Booking, error) {
	row, err := r.queries(ctx).FindBookingByIdempotencyKey(ctx, key)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Booking{}, fmt.Errorf("booking by key: %w", models.ErrNotFound)
	}

	if err != nil {
		return models.Booking{}, fmt.Errorf("find booking by key: %w", err)
	}

	return bookingFromRow(row), nil
}

func (r *bookingRepository) FindBookingByCodeAndPhone(ctx context.Context, code, phone string) (models.Booking, error) {
	row, err := r.queries(ctx).FindBookingByCodeAndPhone(ctx, db.FindBookingByCodeAndPhoneParams{Code: code, Phone: phone})
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Booking{}, fmt.Errorf("booking %s: %w", code, models.ErrNotFound)
	}

	if err != nil {
		return models.Booking{}, fmt.Errorf("find booking: %w", err)
	}

	return bookingFromRow(db.FindBookingByIdempotencyKeyRow(row)), nil
}

func (r *bookingRepository) CountSubmissionsByIP(ctx context.Context, ipHash string, since time.Time) (int, error) {
	count, err := r.queries(ctx).CountSubmissionsByIP(ctx, db.CountSubmissionsByIPParams{
		IpHash: ipHash, Since: pgTime(since),
	})
	if err != nil {
		return 0, fmt.Errorf("count submissions by ip: %w", err)
	}

	return int(count), nil
}

func (r *bookingRepository) CountSubmissionsByPhone(ctx context.Context, phone string, since time.Time) (int, error) {
	count, err := r.queries(ctx).CountSubmissionsByPhone(ctx, db.CountSubmissionsByPhoneParams{
		Phone: phone, Since: pgTime(since),
	})
	if err != nil {
		return 0, fmt.Errorf("count submissions by phone: %w", err)
	}

	return int(count), nil
}

func (r *bookingRepository) CountPendingBookingsByPhone(ctx context.Context, phone string) (int, error) {
	count, err := r.queries(ctx).CountPendingBookingsByPhone(ctx, phone)
	if err != nil {
		return 0, fmt.Errorf("count pending bookings: %w", err)
	}

	return int(count), nil
}

func (r *bookingRepository) RecordSubmission(ctx context.Context, ipHash, phone string, at time.Time) error {
	err := r.queries(ctx).InsertBookingSubmission(ctx, db.InsertBookingSubmissionParams{
		IpHash: ipHash, Phone: phone, CreatedAt: pgTime(at),
	})
	if err != nil {
		return fmt.Errorf("record submission: %w", err)
	}

	return nil
}

// InsertBooking ghi đơn và chỗ chiếm lịch. Chỗ chiếm lịch bị trùng là lỗi của khách, không phải lỗi hệ thống.
func (r *bookingRepository) InsertBooking(ctx context.Context, booking models.Booking, lines []models.QuoteLine) (int64, error) {
	q := r.queries(ctx)

	params, err := insertParams(booking)
	if err != nil {
		return 0, err
	}

	id, err := q.InsertBooking(ctx, params)
	if err != nil {
		if hasPgCode(err, pgUniqueViolation) {
			return 0, fmt.Errorf("booking key already used: %w", models.ErrConflict)
		}

		return 0, fmt.Errorf("insert booking: %w", err)
	}

	for i, line := range lines {
		lineNo, err := checkedInt16(i + 1)
		if err != nil {
			return 0, fmt.Errorf("price line: %w", err)
		}

		err = q.InsertBookingPriceLine(ctx, db.InsertBookingPriceLineParams{
			BookingID: id,
			LineNo:    lineNo,
			StayDate:  pgDate(line.StayDate),
			AmountVnd: line.Amount,
		})
		if err != nil {
			return 0, fmt.Errorf("insert price line: %w", err)
		}
	}

	if err := q.InsertBookingPendingHistory(ctx, id); err != nil {
		return 0, fmt.Errorf("insert booking history: %w", err)
	}

	err = q.InsertBookingOccupancy(ctx, db.InsertBookingOccupancyParams{
		RoomID:    booking.RoomID,
		BookingID: pgtype.Int8{Int64: id, Valid: true},
		StartAt:   pgTime(booking.StartAt),
		EndAt:     pgTime(booking.EndAt),
	})
	if hasPgCode(err, pgExclusionViolation) {
		return 0, fmt.Errorf("khoảng đã có khách: %w", models.ErrConflict)
	}

	if err != nil {
		return 0, fmt.Errorf("insert occupancy: %w", err)
	}

	return id, nil
}

func insertParams(b models.Booking) (db.InsertBookingParams, error) {
	params := db.InsertBookingParams{
		Code:           b.Code,
		RoomID:         b.RoomID,
		StayKind:       b.StayKind,
		BookingDate:    pgDate(b.BookingDate),
		StartAt:        pgTime(b.StartAt),
		EndAt:          pgTime(b.EndAt),
		CustomerName:   b.CustomerName,
		CustomerPhone:  b.CustomerPhone,
		CustomerEmail:  b.CustomerEmail,
		Note:           b.Note,
		TotalVnd:       b.TotalVND,
		IdempotencyKey: b.IdempotencyKey,
	}

	if b.HoldExpiresAt != nil {
		params.HoldExpiresAt = pgTime(*b.HoldExpiresAt)
	}

	guests, err := checkedInt32(b.Guests)
	if err != nil {
		return db.InsertBookingParams{}, fmt.Errorf("guests: %w", err)
	}

	params.Guests = guests

	if b.StayKind != models.StayHour {
		params.CheckIn = pgDate(b.CheckIn)
		params.CheckOut = pgDate(b.CheckOut)

		return params, nil
	}

	startHour, err := checkedInt16(b.StartHour)
	if err != nil {
		return db.InsertBookingParams{}, fmt.Errorf("start hour: %w", err)
	}

	hours, err := checkedInt16(b.Hours)
	if err != nil {
		return db.InsertBookingParams{}, fmt.Errorf("hours: %w", err)
	}

	params.StartHour = pgtype.Int2{Int16: startHour, Valid: true}
	params.Hours = pgtype.Int2{Int16: hours, Valid: true}

	return params, nil
}

// checkedInt32 đổi số nguyên sang int32 và báo lỗi khi vượt phạm vi.
func checkedInt32(v int) (int32, error) {
	if v < math.MinInt32 || v > math.MaxInt32 {
		return 0, fmt.Errorf("%d ngoài phạm vi int32", v)
	}

	return int32(v), nil
}

// checkedInt16 đổi số nguyên sang int16 và báo lỗi khi vượt phạm vi, thay vì cắt bớt im lặng.
func checkedInt16(v int) (int16, error) {
	if v < math.MinInt16 || v > math.MaxInt16 {
		return 0, fmt.Errorf("%d ngoài phạm vi int16", v)
	}

	return int16(v), nil
}

func bookingFromRow(row db.FindBookingByIdempotencyKeyRow) models.Booking {
	booking := models.Booking{
		ID:             row.ID,
		Code:           row.Code,
		RoomID:         row.RoomID,
		RoomName:       row.RoomName,
		StayKind:       row.StayKind,
		BookingDate:    row.BookingDate.Time,
		CheckIn:        row.CheckIn.Time,
		CheckOut:       row.CheckOut.Time,
		StartHour:      int(row.StartHour.Int16),
		Hours:          int(row.Hours.Int16),
		StartAt:        row.StartAt.Time,
		EndAt:          row.EndAt.Time,
		Guests:         int(row.Guests),
		CustomerName:   row.CustomerName,
		CustomerPhone:  row.CustomerPhone,
		CustomerEmail:  row.CustomerEmail,
		Note:           row.Note,
		TotalVND:       row.TotalVnd,
		Status:         row.Status,
		IdempotencyKey: row.IdempotencyKey,
	}

	if row.HoldExpiresAt.Valid {
		t := row.HoldExpiresAt.Time
		booking.HoldExpiresAt = &t
	}

	return booking
}

func pgTime(t time.Time) pgtype.Timestamptz {
	return pgtype.Timestamptz{Time: t, Valid: true}
}

func pgDate(t time.Time) pgtype.Date {
	return pgtype.Date{Time: t, Valid: true}
}

// hasPgCode cho biết err có phải lỗi Postgres với mã cho trước không.
func hasPgCode(err error, code string) bool {
	var pgErr *pgconn.PgError

	return errors.As(err, &pgErr) && pgErr.Code == code
}

func (r *bookingRepository) ListAdminBookings(
	ctx context.Context, branch, status string, limit, offset int,
) ([]models.AdminBookingItem, int, error) {
	filter := pgtype.Text{String: status, Valid: status != ""}
	branchFilter := pgtype.Text{String: branch, Valid: branch != ""}

	total, err := r.queries(ctx).CountAdminBookings(ctx, db.CountAdminBookingsParams{
		Status: filter,
		Branch: branchFilter,
	})
	if err != nil {
		return nil, 0, fmt.Errorf("count admin bookings: %w", err)
	}

	rows, err := r.queries(ctx).ListAdminBookings(ctx, db.ListAdminBookingsParams{
		Status:     filter,
		Branch:     branchFilter,
		PageSize:   checkedInt32OrZero(limit),
		PageOffset: checkedInt32OrZero(offset),
	})
	if err != nil {
		return nil, 0, fmt.Errorf("list admin bookings: %w", err)
	}

	items := make([]models.AdminBookingItem, 0, len(rows))
	for _, row := range rows {
		items = append(items, models.AdminBookingItem{
			Booking: models.Booking{
				Code:         row.Code,
				Status:       row.Status,
				RoomName:     row.RoomName,
				StayKind:     row.StayKind,
				BookingDate:  row.BookingDate.Time,
				CheckIn:      row.CheckIn.Time,
				CheckOut:     row.CheckOut.Time,
				StartHour:    int(row.StartHour.Int16),
				Hours:        int(row.Hours.Int16),
				CustomerName: row.CustomerName,
			},
			CreatedAt: row.CreatedAt.Time,
		})
	}

	return items, int(total), nil
}

func (r *bookingRepository) FindAdminBookingByCode(ctx context.Context, code string) (models.AdminBooking, error) {
	row, err := r.queries(ctx).FindAdminBookingByCode(ctx, code)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.AdminBooking{}, fmt.Errorf("admin booking %s: %w", code, models.ErrNotFound)
	}

	if err != nil {
		return models.AdminBooking{}, fmt.Errorf("find admin booking: %w", err)
	}

	booking := models.Booking{
		ID:             row.ID,
		Code:           row.Code,
		RoomID:         row.RoomID,
		RoomName:       row.RoomName,
		StayKind:       row.StayKind,
		BookingDate:    row.BookingDate.Time,
		CheckIn:        row.CheckIn.Time,
		CheckOut:       row.CheckOut.Time,
		StartHour:      int(row.StartHour.Int16),
		Hours:          int(row.Hours.Int16),
		StartAt:        row.StartAt.Time,
		EndAt:          row.EndAt.Time,
		Guests:         int(row.Guests),
		CustomerName:   row.CustomerName,
		CustomerPhone:  row.CustomerPhone,
		CustomerEmail:  row.CustomerEmail,
		Note:           row.Note,
		TotalVND:       row.TotalVnd,
		Status:         row.Status,
		IdempotencyKey: row.IdempotencyKey,
	}

	if row.HoldExpiresAt.Valid {
		t := row.HoldExpiresAt.Time
		booking.HoldExpiresAt = &t
	}

	priceRows, err := r.queries(ctx).ListBookingPriceLinesByBooking(ctx, row.ID)
	if err != nil {
		return models.AdminBooking{}, fmt.Errorf("list admin booking price lines: %w", err)
	}

	lines := make([]models.QuoteLine, 0, len(priceRows))
	for _, line := range priceRows {
		lines = append(lines, models.QuoteLine{StayDate: line.StayDate.Time, Amount: line.AmountVnd})
	}

	return models.AdminBooking{
		Booking:    booking,
		BranchName: row.BranchName,
		CreatedAt:  row.CreatedAt.Time,
		UpdatedAt:  row.UpdatedAt.Time,
		Lines:      lines,
	}, nil
}

func (r *bookingRepository) UpdateBookingStatus(
	ctx context.Context, id int64, from, to string, at time.Time,
) (bool, error) {
	affected, err := r.queries(ctx).UpdateBookingStatus(ctx, db.UpdateBookingStatusParams{
		ID:         id,
		FromStatus: from,
		ToStatus:   to,
		Now:        pgTime(at),
	})
	if err != nil {
		return false, fmt.Errorf("update booking status: %w", err)
	}

	return affected == 1, nil
}

func (r *bookingRepository) ReleaseBookingOccupancy(ctx context.Context, bookingID int64) error {
	if err := r.queries(ctx).ReleaseBookingOccupancy(ctx, pgtype.Int8{Int64: bookingID, Valid: true}); err != nil {
		return fmt.Errorf("release occupancy: %w", err)
	}

	return nil
}

func (r *bookingRepository) InsertStatusHistory(ctx context.Context, change models.StatusChange) error {
	err := r.queries(ctx).InsertAdminBookingHistory(ctx, db.InsertAdminBookingHistoryParams{
		BookingID:   change.BookingID,
		AdminUserID: pgtype.Int8{Int64: change.Actor.ID, Valid: true},
		FromStatus:  pgtype.Text{String: change.From, Valid: change.From != ""},
		ToStatus:    change.To,
		Reason:      pgtype.Text{String: change.Reason, Valid: change.Reason != ""},
		ChangedAt:   pgTime(change.At),
	})
	if err != nil {
		return fmt.Errorf("insert status history: %w", err)
	}

	return nil
}

func (r *bookingRepository) InsertAuditEvent(ctx context.Context, event models.AuditEvent) error {
	err := r.queries(ctx).InsertAuditEvent(ctx, db.InsertAuditEventParams{
		AdminUserID: event.AdminID,
		Entity:      event.Entity,
		EntityID:    event.EntityID,
		Action:      event.Action,
		Before:      event.Before,
		After:       event.After,
		CreatedAt:   pgTime(event.At),
	})
	if err != nil {
		return fmt.Errorf("insert audit event: %w", err)
	}

	return nil
}

func (r *bookingRepository) ListBookingStatusHistory(
	ctx context.Context, bookingID int64,
) ([]models.BookingHistoryEntry, error) {
	rows, err := r.queries(ctx).ListBookingStatusHistory(ctx, bookingID)
	if err != nil {
		return nil, fmt.Errorf("list status history: %w", err)
	}

	entries := make([]models.BookingHistoryEntry, 0, len(rows))
	for _, row := range rows {
		entries = append(entries, models.BookingHistoryEntry{
			FromStatus: row.FromStatus.String,
			ToStatus:   row.ToStatus,
			Reason:     row.Reason.String,
			AdminEmail: row.AdminEmail.String,
			ChangedAt:  row.ChangedAt.Time,
		})
	}

	return entries, nil
}

// checkedInt32OrZero đổi số trang và kích thước trang sang int32; giá trị đã qua kiểm tra nên không tràn.
func checkedInt32OrZero(v int) int32 {
	if v < 0 || v > math.MaxInt32 {
		return 0
	}

	return int32(v)
}

func (r *bookingRepository) CreateRoomBlock(
	ctx context.Context, roomID uuid.UUID, reason string, start, end time.Time,
) (models.RoomBlock, error) {
	id, err := r.queries(ctx).InsertRoomBlock(ctx, db.InsertRoomBlockParams{
		RoomID:  roomID,
		Reason:  pgtype.Text{String: reason, Valid: true},
		StartAt: pgTime(start),
		EndAt:   pgTime(end),
	})
	if hasPgCode(err, pgExclusionViolation) {
		return models.RoomBlock{}, fmt.Errorf("khoảng khóa đã có đơn hoặc khóa khác: %w", models.ErrConflict)
	}

	if err != nil {
		return models.RoomBlock{}, fmt.Errorf("insert room block: %w", err)
	}

	return models.RoomBlock{ID: id, RoomID: roomID, Reason: reason, StartAt: start, EndAt: end}, nil
}

func (r *bookingRepository) ListRoomBlocks(
	ctx context.Context, roomID uuid.UUID, start, end time.Time,
) ([]models.RoomBlock, error) {
	rows, err := r.queries(ctx).ListRoomBlocks(ctx, db.ListRoomBlocksParams{
		RoomID:  roomID,
		StartAt: pgTime(start),
		EndAt:   pgTime(end),
	})
	if err != nil {
		return nil, fmt.Errorf("list room blocks: %w", err)
	}

	blocks := make([]models.RoomBlock, 0, len(rows))
	for _, row := range rows {
		blocks = append(blocks, models.RoomBlock{
			ID:      row.ID,
			RoomID:  roomID,
			Reason:  row.BlockReason.String,
			StartAt: row.StartAt.Time,
			EndAt:   row.EndAt.Time,
		})
	}

	return blocks, nil
}

func (r *bookingRepository) FindRoomBlock(ctx context.Context, id int64) (models.RoomBlock, error) {
	row, err := r.queries(ctx).FindRoomBlock(ctx, id)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.RoomBlock{}, fmt.Errorf("room block %d: %w", id, models.ErrNotFound)
	}

	if err != nil {
		return models.RoomBlock{}, fmt.Errorf("find room block: %w", err)
	}

	return models.RoomBlock{
		ID:      row.ID,
		RoomID:  row.RoomID,
		Reason:  row.BlockReason.String,
		StartAt: row.StartAt.Time,
		EndAt:   row.EndAt.Time,
	}, nil
}

func (r *bookingRepository) DeactivateRoomBlock(ctx context.Context, id int64) error {
	affected, err := r.queries(ctx).DeactivateRoomBlock(ctx, id)
	if err != nil {
		return fmt.Errorf("deactivate room block: %w", err)
	}

	if affected == 0 {
		return fmt.Errorf("room block %d: %w", id, models.ErrNotFound)
	}

	return nil
}

func (r *bookingRepository) FindCalendarBranch(ctx context.Context, slug string) (models.CalendarBranch, error) {
	row, err := r.queries(ctx).FindCalendarBranch(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.CalendarBranch{}, fmt.Errorf("branch %s: %w", slug, models.ErrNotFound)
	}

	if err != nil {
		return models.CalendarBranch{}, fmt.Errorf("find calendar branch: %w", err)
	}

	return models.CalendarBranch{ID: row.ID, Slug: row.Slug, Name: row.Name}, nil
}

func (r *bookingRepository) ListCalendarRooms(ctx context.Context, branchID int64) ([]models.CalendarRoom, error) {
	rows, err := r.queries(ctx).ListCalendarRooms(ctx, branchID)
	if err != nil {
		return nil, fmt.Errorf("list calendar rooms: %w", err)
	}

	rooms := make([]models.CalendarRoom, 0, len(rows))
	for _, row := range rows {
		rooms = append(rooms, models.CalendarRoom{ID: row.ID, Slug: row.Slug, Name: row.Name})
	}

	return rooms, nil
}

func (r *bookingRepository) ListCalendarOccupancies(
	ctx context.Context, branchID int64, start, end time.Time,
) ([]models.CalendarOccupancy, error) {
	rows, err := r.queries(ctx).ListCalendarOccupancies(ctx, db.ListCalendarOccupanciesParams{
		BranchID: branchID,
		SinceAt:  pgTime(start),
		UntilAt:  pgTime(end),
	})
	if err != nil {
		return nil, fmt.Errorf("list calendar occupancies: %w", err)
	}

	items := make([]models.CalendarOccupancy, 0, len(rows))
	for _, row := range rows {
		items = append(items, models.CalendarOccupancy{
			ID:            row.ID,
			RoomID:        row.RoomID,
			Kind:          row.Kind,
			BookingCode:   row.BookingCode,
			BookingStatus: row.BookingStatus,
			BlockReason:   row.BlockReason,
			StartAt:       row.StartAt.Time,
			EndAt:         row.EndAt.Time,
		})
	}

	return items, nil
}

func (r *bookingRepository) ListSettings(ctx context.Context) ([]models.Setting, error) {
	rows, err := r.queries(ctx).ListSettingRows(ctx)
	if err != nil {
		return nil, fmt.Errorf("list settings: %w", err)
	}

	settings := make([]models.Setting, 0, len(rows))
	for _, row := range rows {
		settings = append(settings, settingFromRow(row.Key, row.Value, row.Description, row.UpdatedAt))
	}

	return settings, nil
}

func (r *bookingRepository) UpdateSetting(ctx context.Context, key, value string) (models.Setting, error) {
	row, err := r.queries(ctx).UpdateSettingValue(ctx, db.UpdateSettingValueParams{Key: key, Value: value})
	if errors.Is(err, pgx.ErrNoRows) {
		return models.Setting{}, fmt.Errorf("setting %s: %w", key, models.ErrNotFound)
	}

	if err != nil {
		return models.Setting{}, fmt.Errorf("update setting: %w", err)
	}

	return settingFromRow(row.Key, row.Value, row.Description, row.UpdatedAt), nil
}

func (r *bookingRepository) ListAffectedHourBookings(
	ctx context.Context, open, closeHour, minHours int,
) ([]models.AffectedBooking, error) {
	rows, err := r.queries(ctx).ListHourBookingsOutside(ctx, db.ListHourBookingsOutsideParams{
		Open:     checkedInt32OrZero(open),
		Close:    checkedInt32OrZero(closeHour),
		MinHours: checkedInt32OrZero(minHours),
	})
	if err != nil {
		return nil, fmt.Errorf("list affected bookings: %w", err)
	}

	items := make([]models.AffectedBooking, 0, len(rows))
	for _, row := range rows {
		items = append(items, models.AffectedBooking{Code: row.Code, RoomName: row.RoomName, Status: row.Status})
	}

	return items, nil
}

func settingFromRow(key, value, description string, updatedAt pgtype.Timestamptz) models.Setting {
	return models.Setting{Key: key, Value: value, Description: description, UpdatedAt: updatedAt.Time}
}

func (r *bookingRepository) EnqueueNotification(ctx context.Context, n models.Notification) error {
	payload, err := json.Marshal(map[string]string{"subject": n.Subject, "body": n.Body})
	if err != nil {
		return fmt.Errorf("marshal notification: %w", err)
	}

	err = r.queries(ctx).InsertNotification(ctx, db.InsertNotificationParams{
		BookingID: n.BookingID, Recipient: n.Recipient, Kind: n.Kind, Payload: payload,
	})
	if err != nil {
		return fmt.Errorf("enqueue notification: %w", err)
	}

	return nil
}

func (r *bookingRepository) ListActiveAdminEmails(ctx context.Context) ([]string, error) {
	emails, err := r.queries(ctx).ListActiveAdminEmails(ctx)
	if err != nil {
		return nil, fmt.Errorf("list admin emails: %w", err)
	}

	return emails, nil
}
