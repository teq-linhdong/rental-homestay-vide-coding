package repository

import (
	"context"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"happy-home/backend/internal/models"
	"happy-home/backend/internal/repository/db"
)

type roomRepository struct {
	queries *db.Queries
	runner  TxRunner
	// imageBaseURL là gốc để ghép khóa ảnh thành URL công khai.
	imageBaseURL string
}

// NewRoomRepository tạo RoomRepository từ pool. Các hàm ghi quản trị chạy trong giao dịch khi gọi qua Transact.
// imageBaseURL là địa chỉ công khai của kho ảnh, dùng để ghép URL cho ảnh phòng.
func NewRoomRepository(pool *pgxpool.Pool, imageBaseURL string) RoomRepository {
	return &roomRepository{queries: db.New(pool), runner: NewTxRunner(pool), imageBaseURL: imageBaseURL}
}

// imageURL ghép khóa ảnh với gốc công khai. Khóa đã là URL đầy đủ (dữ liệu mẫu) thì giữ nguyên.
func (r *roomRepository) imageURL(key string) string {
	if strings.HasPrefix(key, "http://") || strings.HasPrefix(key, "https://") {
		return key
	}

	return strings.TrimRight(r.imageBaseURL, "/") + "/" + key
}

// writer trả truy vấn chạy trên giao dịch hiện tại nếu có, không thì chạy trên pool.
func (r *roomRepository) writer(ctx context.Context) *db.Queries {
	if conn, ok := ctx.Value(connKey{}).(DBTX); ok {
		return db.New(conn)
	}

	return r.queries
}

// Transact chạy fn trong một giao dịch; các hàm ghi bên trong dùng chung giao dịch đó.
func (r *roomRepository) Transact(ctx context.Context, fn func(ctx context.Context) error) error {
	return r.runner.RunInTx(ctx, func(txCtx context.Context, conn DBTX) error {
		return fn(context.WithValue(txCtx, connKey{}, conn))
	})
}

func (r *roomRepository) ListAdminBranches(ctx context.Context) ([]models.AdminBranch, error) {
	rows, err := r.queries.ListAdminBranches(ctx)
	if err != nil {
		return nil, fmt.Errorf("list admin branches: %w", err)
	}

	branches := make([]models.AdminBranch, 0, len(rows))
	for _, row := range rows {
		branches = append(branches, models.AdminBranch{
			Slug:     row.Slug,
			Name:     row.Name,
			District: row.District,
			Address:  row.Address,
			MapURL:   textPtr(row.MapUrl),
			IsActive: row.IsActive,
		})
	}

	return branches, nil
}

func (r *roomRepository) InsertBranch(ctx context.Context, branch models.AdminBranchInput) error {
	err := r.writer(ctx).InsertBranch(ctx, db.InsertBranchParams{
		Slug:     branch.Slug,
		Name:     branch.Name,
		District: branch.District,
		Address:  branch.Address,
		MapUrl:   textFromPtr(branch.MapURL),
		IsActive: branch.IsActive,
	})
	if hasPgCode(err, pgUniqueViolation) {
		return fmt.Errorf("insert branch %s: %w", branch.Slug, models.ErrConflict)
	}
	if err != nil {
		return fmt.Errorf("insert branch %s: %w", branch.Slug, err)
	}

	return nil
}

func (r *roomRepository) UpdateBranch(ctx context.Context, slug string, branch models.AdminBranchInput) error {
	affected, err := r.writer(ctx).UpdateBranch(ctx, db.UpdateBranchParams{
		Slug:     slug,
		Name:     branch.Name,
		District: branch.District,
		Address:  branch.Address,
		MapUrl:   textFromPtr(branch.MapURL),
		IsActive: branch.IsActive,
	})
	if err != nil {
		return fmt.Errorf("update branch %s: %w", slug, err)
	}
	if affected == 0 {
		return fmt.Errorf("update branch %s: %w", slug, models.ErrNotFound)
	}

	return nil
}

func (r *roomRepository) FindBranchID(ctx context.Context, slug string) (int64, error) {
	id, err := r.writer(ctx).FindBranchID(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, fmt.Errorf("find branch %s: %w", slug, models.ErrNotFound)
	}
	if err != nil {
		return 0, fmt.Errorf("find branch %s: %w", slug, err)
	}

	return id, nil
}

func (r *roomRepository) ListAdminRooms(ctx context.Context) ([]models.AdminRoom, error) {
	rows, err := r.queries.ListAdminRooms(ctx)
	if err != nil {
		return nil, fmt.Errorf("list admin rooms: %w", err)
	}

	rooms := make([]models.AdminRoom, 0, len(rows))
	for _, row := range rows {
		rooms = append(rooms, models.AdminRoom{
			Slug:             row.Slug,
			BranchSlug:       row.BranchSlug,
			Code:             row.Code,
			RoomType:         row.RoomType,
			Name:             row.Name,
			Description:      row.Description,
			MaxGuests:        int(row.MaxGuests),
			IncludedGuests:   int(row.IncludedGuests),
			ExtraGuestFeeVND: row.ExtraGuestFeeVnd,
			IsActive:         row.IsActive,
			NightPriceVND:    row.NightVnd.Int64,
			Combos: models.ComboPrices{
				TwoHours: row.TwoHoursVnd.Int64, ThreeHours: row.ThreeHoursVnd.Int64, FourHours: row.FourHoursVnd.Int64,
				SixHours: row.SixHoursVnd.Int64, SevenHours: row.SevenHoursVnd.Int64,
				Overnight: row.OvernightVnd.Int64, ExtraHour: row.ExtraHourVnd.Int64,
			},
			ImageCount: int(row.ImageCount),
		})
	}

	return rooms, nil
}

func (r *roomRepository) InsertRoom(ctx context.Context, branchID int64, room models.AdminRoomInput) (uuid.UUID, error) {
	id, err := r.writer(ctx).InsertRoom(ctx, db.InsertRoomParams{
		BranchID:         branchID,
		Slug:             room.Slug,
		Code:             room.Code,
		RoomType:         room.RoomType,
		Name:             room.Name,
		Description:      room.Description,
		MaxGuests:        guestCount(room.MaxGuests),
		IncludedGuests:   guestCount(room.IncludedGuests),
		ExtraGuestFeeVnd: room.ExtraGuestFeeVND,
		IsActive:         room.IsActive,
	})
	if hasPgCode(err, pgUniqueViolation) {
		return uuid.Nil, fmt.Errorf("insert room %s: %w", room.Slug, models.ErrConflict)
	}
	if err != nil {
		return uuid.Nil, fmt.Errorf("insert room %s: %w", room.Slug, err)
	}

	return id, nil
}

func (r *roomRepository) UpdateRoom(ctx context.Context, slug string, room models.AdminRoomInput) error {
	affected, err := r.writer(ctx).UpdateRoom(ctx, db.UpdateRoomParams{
		Slug:             slug,
		Code:             room.Code,
		RoomType:         room.RoomType,
		Name:             room.Name,
		Description:      room.Description,
		MaxGuests:        guestCount(room.MaxGuests),
		IncludedGuests:   guestCount(room.IncludedGuests),
		ExtraGuestFeeVnd: room.ExtraGuestFeeVND,
		IsActive:         room.IsActive,
	})
	if hasPgCode(err, pgUniqueViolation) {
		return fmt.Errorf("update room %s: %w", slug, models.ErrConflict)
	}
	if err != nil {
		return fmt.Errorf("update room %s: %w", slug, err)
	}
	if affected == 0 {
		return fmt.Errorf("update room %s: %w", slug, models.ErrNotFound)
	}

	return nil
}

func (r *roomRepository) FindRoomID(ctx context.Context, slug string) (uuid.UUID, error) {
	id, err := r.writer(ctx).FindRoomID(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return uuid.Nil, fmt.Errorf("find room %s: %w", slug, models.ErrNotFound)
	}
	if err != nil {
		return uuid.Nil, fmt.Errorf("find room %s: %w", slug, err)
	}

	return id, nil
}

func (r *roomRepository) UpsertBasePrice(ctx context.Context, roomID uuid.UUID, nightVND int64) error {
	q := r.writer(ctx)
	affected, err := q.UpdateBasePriceRule(ctx, db.UpdateBasePriceRuleParams{RoomID: roomID, NightVnd: nightVND})
	if err != nil {
		return fmt.Errorf("update base price of room %s: %w", roomID, err)
	}
	if affected > 0 {
		return nil
	}

	err = q.InsertBasePriceRule(ctx, db.InsertBasePriceRuleParams{RoomID: roomID, NightVnd: nightVND})
	if err != nil {
		return fmt.Errorf("insert base price of room %s: %w", roomID, err)
	}

	return nil
}

func (r *roomRepository) GetComboPrices(ctx context.Context, roomID uuid.UUID) (models.ComboPrices, error) {
	row, err := r.writer(ctx).GetRoomComboPrices(ctx, roomID)
	if errors.Is(err, pgx.ErrNoRows) {
		// Phòng chỉ đặt theo ngày không có dòng giá combo.
		return models.ComboPrices{}, nil
	}
	if err != nil {
		return models.ComboPrices{}, fmt.Errorf("combo prices of room %s: %w", roomID, err)
	}

	return models.ComboPrices{
		TwoHours: row.TwoHoursVnd.Int64, ThreeHours: row.ThreeHoursVnd.Int64, FourHours: row.FourHoursVnd.Int64,
		SixHours: row.SixHoursVnd.Int64, SevenHours: row.SevenHoursVnd.Int64,
		Overnight: row.OvernightVnd.Int64, ExtraHour: row.ExtraHourVnd.Int64,
	}, nil
}

func (r *roomRepository) UpsertComboPrices(ctx context.Context, roomID uuid.UUID, prices models.ComboPrices) error {
	err := r.writer(ctx).UpsertRoomComboPrices(ctx, db.UpsertRoomComboPricesParams{
		RoomID: roomID, TwoHoursVnd: prices.TwoHours, ThreeHoursVnd: prices.ThreeHours, FourHoursVnd: prices.FourHours,
		SixHoursVnd: prices.SixHours, SevenHoursVnd: prices.SevenHours,
		OvernightVnd: prices.Overnight, ExtraHourVnd: prices.ExtraHour,
	})
	if err != nil {
		return fmt.Errorf("save combo prices of room %s: %w", roomID, err)
	}

	return nil
}

func textFromPtr(value *string) pgtype.Text {
	if value == nil {
		return pgtype.Text{}
	}

	return pgtype.Text{String: *value, Valid: true}
}

func (r *roomRepository) ListBranches(ctx context.Context) ([]models.Branch, error) {
	rows, err := r.queries.ListBranches(ctx)
	if err != nil {
		return nil, fmt.Errorf("list branches: %w", err)
	}

	branches := make([]models.Branch, 0, len(rows))
	for _, row := range rows {
		branch := models.Branch{
			Slug:     row.Slug,
			Name:     row.Name,
			District: row.District,
			Address:  row.Address,
			MapURL:   textPtr(row.MapUrl),
			Combos:   row.Combos,
		}
		branch.Location = coordinates(row.Lat, row.Lng)
		branches = append(branches, branch)
	}

	return branches, nil
}

func (r *roomRepository) ListAmenities(ctx context.Context) ([]models.Amenity, error) {
	rows, err := r.queries.ListAmenities(ctx)
	if err != nil {
		return nil, fmt.Errorf("list amenities: %w", err)
	}

	amenities := make([]models.Amenity, 0, len(rows))
	for _, row := range rows {
		amenities = append(amenities, models.Amenity{Slug: row.Code, Label: row.Name})
	}

	return amenities, nil
}

func (r *roomRepository) CountRooms(ctx context.Context, filter models.RoomFilter) (int, error) {
	total, err := r.queries.CountRooms(ctx, countParams(filter))
	if err != nil {
		return 0, fmt.Errorf("count rooms: %w", err)
	}

	return int(total), nil
}

func (r *roomRepository) ListRooms(
	ctx context.Context, filter models.RoomFilter, limit, offset int,
) ([]models.RoomSummary, error) {
	rows, err := r.queries.ListRooms(ctx, db.ListRoomsParams{
		BranchSlug:     branchParam(filter),
		MinGuests:      minGuestsParam(filter),
		AmenityCodes:   nonNil(filter.AmenitySlugs),
		RoomTypes:      nonNil(filter.RoomTypes),
		PriceMin:       int8Param(filter.PriceMin),
		PriceMax:       int8Param(filter.PriceMax),
		FreeFrom:       timestampParam(filter.FreeFrom),
		FreeTo:         timestampParam(filter.FreeTo),
		NeedsHourly:    filter.NeedsHourly,
		NeedsOvernight: filter.NeedsOvernight,
		Sort:           filter.Sort,
		PageSize:       int32(limit),  //nolint:gosec // service giới hạn số phòng mỗi trang
		PageOffset:     int32(offset), //nolint:gosec // offset do service tính từ số trang đã kiểm tra
	})
	if err != nil {
		return nil, fmt.Errorf("list rooms: %w", err)
	}

	summaries := make([]roomSummaryRow, 0, len(rows))
	for _, row := range rows {
		summaries = append(summaries, roomSummaryRow{
			ID: row.ID, Slug: row.Slug, Code: row.Code, RoomType: row.RoomType, Name: row.Name, MaxGuests: row.MaxGuests,
			AreaM2: row.AreaM2, BranchSlug: row.BranchSlug, BranchName: row.BranchName,
			BranchDistrict: row.BranchDistrict, NightlyFrom: row.NightlyFrom, HourlyFrom: row.HourlyFrom,
			HourlyFromHours: row.HourlyFromHours,
			Booked:          row.Booked,
		})
	}

	return r.assembleSummaries(ctx, summaries)
}

func (r *roomRepository) ListFeaturedRooms(ctx context.Context) ([]models.RoomSummary, error) {
	rows, err := r.queries.ListFeaturedRooms(ctx)
	if err != nil {
		return nil, fmt.Errorf("list featured rooms: %w", err)
	}

	summaries := make([]roomSummaryRow, 0, len(rows))
	for _, row := range rows {
		summaries = append(summaries, roomSummaryRow{
			ID: row.ID, Slug: row.Slug, Code: row.Code, RoomType: row.RoomType, Name: row.Name, MaxGuests: row.MaxGuests,
			AreaM2: row.AreaM2, BranchSlug: row.BranchSlug, BranchName: row.BranchName,
			BranchDistrict: row.BranchDistrict, NightlyFrom: row.NightlyFrom, HourlyFrom: row.HourlyFrom,
			HourlyFromHours: row.HourlyFromHours,
		})
	}

	return r.assembleSummaries(ctx, summaries)
}

func (r *roomRepository) GetRoom(ctx context.Context, slug string) (models.RoomDetail, error) {
	row, err := r.queries.GetRoomBySlug(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return models.RoomDetail{}, fmt.Errorf("room %q: %w", slug, models.ErrNotFound)
	}

	if err != nil {
		return models.RoomDetail{}, fmt.Errorf("get room %q: %w", slug, err)
	}

	media, err := r.loadMedia(ctx, []uuid.UUID{row.ID})
	if err != nil {
		return models.RoomDetail{}, err
	}

	rules := media.prices[row.ID]
	if len(rules) == 0 {
		return models.RoomDetail{}, fmt.Errorf("room %q has no price rules", slug)
	}

	nightly := lowestNight(rules)

	combos, err := r.GetComboPrices(ctx, row.ID)
	if err != nil {
		return models.RoomDetail{}, fmt.Errorf("room %q: %w", slug, err)
	}

	hourlyFrom, hourlyFromHours := shortestCombo(combos)

	amenities := media.amenities[row.ID]
	features := make([]string, 0, len(amenities))
	highlights := make([]models.Amenity, 0, len(amenities))
	for _, amenity := range amenities {
		features = append(features, amenity.Label)
		if amenity.Highlight {
			highlights = append(highlights, amenity)
		}
	}

	images := media.images[row.ID]

	return models.RoomDetail{
		ID:       row.ID,
		Slug:     row.Slug,
		Code:     row.Code,
		RoomType: row.RoomType,
		Branch: models.RoomDetailBranch{
			Slug:     row.BranchSlug,
			Name:     row.BranchName,
			District: row.BranchDistrict,
			Address:  row.BranchAddress,
			MapURL:   textPtr(row.BranchMapUrl),
			Location: coordinates(row.BranchLat, row.BranchLng),
		},
		Name:                row.Name,
		MaxGuests:           int(row.MaxGuests),
		AreaM2:              intPtr(row.AreaM2),
		Amenities:           highlights,
		NightlyPriceFrom:    nightly,
		HourlyPriceFrom:     hourlyFrom,
		HourlyFromHours:     hourlyFromHours,
		Combos:              combos,
		CoverImage:          firstImage(images),
		Floor:               int(row.Floor),
		Description:         row.Description,
		Images:              images,
		Features:            features,
		PriceTiers:          priceTiers(rules),
		Rules:               row.Rules,
		CancellationSummary: row.CancellationSummary,
	}, nil
}

func (r *roomRepository) ListSettings(ctx context.Context) (map[string]string, error) {
	rows, err := r.queries.ListSettings(ctx)
	if err != nil {
		return nil, fmt.Errorf("list settings: %w", err)
	}

	settings := make(map[string]string, len(rows))
	for _, row := range rows {
		settings[row.Key] = row.Value
	}

	return settings, nil
}

// roomSummaryRow gom các cột chung của truy vấn danh sách và phòng nổi bật.
type roomSummaryRow struct {
	ID              uuid.UUID
	Slug            string
	Code            string
	RoomType        string
	Name            string
	MaxGuests       int32
	AreaM2          pgtype.Int4
	BranchSlug      string
	BranchName      string
	BranchDistrict  string
	NightlyFrom     int64
	HourlyFrom      int64
	HourlyFromHours int32
	Booked          bool
}

// assembleSummaries ghép ảnh bìa và tiện nghi nổi bật vào từng phòng, với đúng hai truy vấn theo lô.
func (r *roomRepository) assembleSummaries(ctx context.Context, rows []roomSummaryRow) ([]models.RoomSummary, error) {
	if len(rows) == 0 {
		return []models.RoomSummary{}, nil
	}

	ids := make([]uuid.UUID, 0, len(rows))
	for _, row := range rows {
		ids = append(ids, row.ID)
	}

	media, err := r.loadMedia(ctx, ids)
	if err != nil {
		return nil, err
	}

	summaries := make([]models.RoomSummary, 0, len(rows))
	for _, row := range rows {
		highlights := make([]models.Amenity, 0)
		for _, amenity := range media.amenities[row.ID] {
			if amenity.Highlight {
				highlights = append(highlights, amenity)
			}
		}

		summaries = append(summaries, models.RoomSummary{
			Slug:     row.Slug,
			Code:     row.Code,
			RoomType: row.RoomType,
			Booked:   row.Booked,
			Branch: models.RoomBranch{
				Slug:     row.BranchSlug,
				Name:     row.BranchName,
				District: row.BranchDistrict,
			},
			Name:             row.Name,
			MaxGuests:        int(row.MaxGuests),
			AreaM2:           intPtr(row.AreaM2),
			Amenities:        highlights,
			NightlyPriceFrom: row.NightlyFrom,
			HourlyPriceFrom:  row.HourlyFrom,
			HourlyFromHours:  int(row.HourlyFromHours),
			CoverImage:       firstImage(media.images[row.ID]),
		})
	}

	return summaries, nil
}

// roomMedia là dữ liệu đi kèm phòng, tải theo lô cho cả danh sách.
type roomMedia struct {
	images    map[uuid.UUID][]models.Image
	amenities map[uuid.UUID][]models.Amenity
	prices    map[uuid.UUID][]priceRule
}

// priceRule là một quy tắc giá đã đọc từ database.
type priceRule struct {
	night int64
	label string
}

func (r *roomRepository) loadMedia(ctx context.Context, ids []uuid.UUID) (roomMedia, error) {
	images, err := r.queries.ListRoomImages(ctx, ids)
	if err != nil {
		return roomMedia{}, fmt.Errorf("list room images: %w", err)
	}

	amenities, err := r.queries.ListRoomAmenities(ctx, ids)
	if err != nil {
		return roomMedia{}, fmt.Errorf("list room amenities: %w", err)
	}

	prices, err := r.queries.ListRoomPriceRules(ctx, ids)
	if err != nil {
		return roomMedia{}, fmt.Errorf("list room price rules: %w", err)
	}

	media := roomMedia{
		images:    make(map[uuid.UUID][]models.Image),
		amenities: make(map[uuid.UUID][]models.Amenity),
		prices:    make(map[uuid.UUID][]priceRule),
	}

	for _, row := range images {
		media.images[row.RoomID] = append(media.images[row.RoomID], models.Image{URL: r.imageURL(row.StorageKey), Alt: row.Alt})
	}

	for _, row := range amenities {
		media.amenities[row.RoomID] = append(media.amenities[row.RoomID], models.Amenity{
			Slug: row.Code, Label: row.Name, Highlight: row.IsHighlight,
		})
	}

	for _, row := range prices {
		if !row.RoomID.Valid {
			continue
		}

		media.prices[row.RoomID.UUID] = append(media.prices[row.RoomID.UUID], priceRule{
			night: row.NightVnd, label: row.Label,
		})
	}

	return media, nil
}

// lowestNight trả giá một đêm thấp nhất trên các quy tắc của phòng.
func lowestNight(rules []priceRule) int64 {
	var lowest int64

	for i, rule := range rules {
		if i == 0 || rule.night < lowest {
			lowest = rule.night
		}
	}

	return lowest
}

func priceTiers(rules []priceRule) []models.PriceTier {
	tiers := make([]models.PriceTier, 0, len(rules))
	for _, rule := range rules {
		tiers = append(tiers, models.PriceTier{Label: rule.label, Price: rule.night})
	}

	return tiers
}

func firstImage(images []models.Image) *models.Image {
	if len(images) == 0 {
		return nil
	}

	return &images[0]
}

func countParams(filter models.RoomFilter) db.CountRoomsParams {
	return db.CountRoomsParams{
		BranchSlug:     branchParam(filter),
		MinGuests:      minGuestsParam(filter),
		AmenityCodes:   nonNil(filter.AmenitySlugs),
		RoomTypes:      nonNil(filter.RoomTypes),
		PriceMin:       int8Param(filter.PriceMin),
		PriceMax:       int8Param(filter.PriceMax),
		FreeFrom:       timestampParam(filter.FreeFrom),
		FreeTo:         timestampParam(filter.FreeTo),
		NeedsHourly:    filter.NeedsHourly,
		NeedsOvernight: filter.NeedsOvernight,
	}
}

func timestampParam(t *time.Time) pgtype.Timestamptz {
	if t == nil {
		return pgtype.Timestamptz{}
	}

	return pgtype.Timestamptz{Time: *t, Valid: true}
}

func branchParam(filter models.RoomFilter) pgtype.Text {
	return pgtype.Text{String: filter.BranchSlug, Valid: filter.BranchSlug != ""}
}

func minGuestsParam(filter models.RoomFilter) pgtype.Int4 {
	return pgtype.Int4{Int32: int32(filter.MinGuests), Valid: filter.MinGuests > 0} //nolint:gosec // service chỉ cho 1 đến 6
}

func int8Param(value *int64) pgtype.Int8 {
	if value == nil {
		return pgtype.Int8{}
	}

	return pgtype.Int8{Int64: *value, Valid: true}
}

func nonNil(values []string) []string {
	if values == nil {
		return []string{}
	}

	return values
}

func textPtr(value pgtype.Text) *string {
	if !value.Valid {
		return nil
	}

	return &value.String
}

func intPtr(value pgtype.Int4) *int {
	if !value.Valid {
		return nil
	}

	v := int(value.Int32)

	return &v
}

func coordinates(lat, lng pgtype.Float8) *models.Coordinates {
	if !lat.Valid || !lng.Valid {
		return nil
	}

	return &models.Coordinates{Lat: lat.Float64, Lng: lng.Float64}
}

func (r *roomRepository) FindPublicRoomID(ctx context.Context, slug string) (uuid.UUID, error) {
	id, err := r.queries.FindPublicRoomID(ctx, slug)
	if errors.Is(err, pgx.ErrNoRows) {
		return uuid.Nil, fmt.Errorf("room %q: %w", slug, models.ErrNotFound)
	}

	if err != nil {
		return uuid.Nil, fmt.Errorf("find room %q: %w", slug, err)
	}

	return id, nil
}

func (r *roomRepository) ListActiveOccupancies(
	ctx context.Context, roomID uuid.UUID, since, until time.Time,
) ([]models.Occupancy, error) {
	rows, err := r.queries.ListActiveOccupancies(ctx, db.ListActiveOccupanciesParams{
		RoomID:  roomID,
		SinceAt: pgtype.Timestamptz{Time: since, Valid: true},
		UntilAt: pgtype.Timestamptz{Time: until, Valid: true},
	})
	if err != nil {
		return nil, fmt.Errorf("list occupancies of room %s: %w", roomID, err)
	}

	occupancies := make([]models.Occupancy, 0, len(rows))
	for _, row := range rows {
		occupancies = append(occupancies, models.Occupancy{Start: row.StartAt.Time, End: row.EndAt.Time})
	}

	return occupancies, nil
}

func (r *roomRepository) ListPriceRules(ctx context.Context, roomID uuid.UUID) ([]models.PriceRule, error) {
	rows, err := r.queries.ListPriceRules(ctx, roomID)
	if err != nil {
		return nil, fmt.Errorf("list price rules of room %s: %w", roomID, err)
	}

	rules := make([]models.PriceRule, 0, len(rows))
	for _, row := range rows {
		rule := models.PriceRule{
			RoomSpecific: row.RoomID.Valid,
			Kind:         row.Kind,
			DateFrom:     dateOrNil(row.DateFrom),
			DateTo:       dateOrNil(row.DateTo),
			NightVND:     row.NightVnd,
			Priority:     int(row.Priority),
		}

		if row.Weekdays != nil {
			rule.Weekdays = make([]int, 0, len(row.Weekdays))
			for _, weekday := range row.Weekdays {
				rule.Weekdays = append(rule.Weekdays, int(weekday))
			}
		}

		rules = append(rules, rule)
	}

	return rules, nil
}

func dateOrNil(value pgtype.Date) *time.Time {
	if !value.Valid {
		return nil
	}

	t := value.Time

	return &t
}

// guestCount đổi số khách sang kiểu cột. Giá trị đã được service kiểm tra trong khoảng 1 đến 20,
// hàm này chỉ giữ ranh giới an toàn để không tràn số nếu có lỗi gọi.
func guestCount(value int) int32 {
	if value < 0 || value > math.MaxInt32 {
		return 0
	}

	return int32(value)
}

// NewRoomImageRepository tạo RoomImageRepository từ pool. Cùng cách với NewRoomRepository.
func NewRoomImageRepository(pool *pgxpool.Pool, imageBaseURL string) RoomImageRepository {
	return NewRoomRepository(pool, imageBaseURL).(*roomRepository)
}

func (r *roomRepository) ListRoomImages(ctx context.Context, roomID uuid.UUID) ([]models.RoomImage, error) {
	rows, err := r.writer(ctx).ListRoomImagesByRoomID(ctx, roomID)
	if err != nil {
		return nil, fmt.Errorf("list room images %s: %w", roomID, err)
	}

	images := make([]models.RoomImage, 0, len(rows))
	for _, row := range rows {
		images = append(images, models.RoomImage{ID: row.ID, Key: row.StorageKey, URL: r.imageURL(row.StorageKey), Alt: row.Alt, SortOrder: int(row.SortOrder)})
	}

	return images, nil
}

func (r *roomRepository) AppendRoomImage(ctx context.Context, roomID uuid.UUID, key, alt string) (models.RoomImage, error) {
	q := r.writer(ctx)

	sortOrder, err := q.NextRoomImageSortOrder(ctx, roomID)
	if err != nil {
		return models.RoomImage{}, fmt.Errorf("next room image order %s: %w", roomID, err)
	}

	id, err := q.InsertRoomImage(ctx, db.InsertRoomImageParams{
		RoomID: roomID, StorageKey: key, Alt: alt, SortOrder: sortOrder,
	})
	if err != nil {
		return models.RoomImage{}, fmt.Errorf("insert room image %s: %w", roomID, err)
	}

	return models.RoomImage{ID: id, Key: key, URL: r.imageURL(key), Alt: alt, SortOrder: int(sortOrder)}, nil
}

func (r *roomRepository) FindRoomImageKey(ctx context.Context, roomID uuid.UUID, imageID int64) (string, error) {
	key, err := r.writer(ctx).FindRoomImageKey(ctx, db.FindRoomImageKeyParams{ID: imageID, RoomID: roomID})
	if errors.Is(err, pgx.ErrNoRows) {
		return "", fmt.Errorf("find room image %d: %w", imageID, models.ErrNotFound)
	}
	if err != nil {
		return "", fmt.Errorf("find room image %d: %w", imageID, err)
	}

	return key, nil
}

func (r *roomRepository) DeleteRoomImage(ctx context.Context, roomID uuid.UUID, imageID int64) error {
	affected, err := r.writer(ctx).DeleteRoomImage(ctx, db.DeleteRoomImageParams{ID: imageID, RoomID: roomID})
	if err != nil {
		return fmt.Errorf("delete room image %d: %w", imageID, err)
	}
	if affected == 0 {
		return fmt.Errorf("delete room image %d: %w", imageID, models.ErrNotFound)
	}

	return nil
}

func (r *roomRepository) UpdateRoomImageSortOrder(ctx context.Context, roomID uuid.UUID, imageID int64, sortOrder int) error {
	if sortOrder < 0 || sortOrder > math.MaxInt32 {
		return fmt.Errorf("update room image order %d: vị trí %d ngoài khoảng: %w", imageID, sortOrder, models.ErrInvalidInput)
	}

	affected, err := r.writer(ctx).UpdateRoomImageSortOrder(ctx, db.UpdateRoomImageSortOrderParams{
		ID: imageID, RoomID: roomID, SortOrder: int32(sortOrder),
	})
	if err != nil {
		return fmt.Errorf("update room image order %d: %w", imageID, err)
	}
	if affected == 0 {
		return fmt.Errorf("update room image order %d: %w", imageID, models.ErrNotFound)
	}

	return nil
}

// shortestCombo trả giá và số giờ của gói theo giờ ngắn nhất phòng bán, cùng cách chọn với ListRooms.
func shortestCombo(prices models.ComboPrices) (price int64, hours int) {
	for _, combo := range []struct {
		price int64
		hours int
	}{{prices.TwoHours, 2}, {prices.ThreeHours, 3}, {prices.FourHours, 4}, {prices.SixHours, 6}, {prices.SevenHours, 7}} {
		if combo.price > 0 {
			return combo.price, combo.hours
		}
	}

	return 0, 0
}
