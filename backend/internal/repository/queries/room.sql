-- name: ListBranches :many
SELECT b.slug, b.name, b.district, b.address, b.map_url, b.lat, b.lng,
    -- Gói các phòng đang hiện của cơ sở có bán, cho ô tìm kiếm.
    ARRAY(
        SELECT DISTINCT offer.code
        FROM rooms r
        JOIN room_combo_prices c ON c.room_id = r.id
        CROSS JOIN LATERAL (VALUES
            ('2h', c.two_hours_vnd), ('3h', c.three_hours_vnd), ('4h', c.four_hours_vnd),
            ('6h', c.six_hours_vnd), ('7h', c.seven_hours_vnd), ('overnight', c.overnight_vnd)
        ) AS offer(code, price)
        WHERE r.branch_id = b.id AND r.is_active AND offer.price IS NOT NULL
        ORDER BY offer.code
    )::text[] AS combos
FROM branches b
WHERE b.is_active
ORDER BY b.sort_order, b.id;

-- name: ListAmenities :many
SELECT code, name
FROM amenities
ORDER BY sort_order, id;

-- name: CountRooms :one
SELECT count(*)::bigint AS total
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.is_active
  AND b.is_active
  AND EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base')
  AND (sqlc.narg('branch_slug')::text IS NULL OR b.slug = sqlc.narg('branch_slug')::text)
  AND (sqlc.narg('min_guests')::integer IS NULL OR r.max_guests >= sqlc.narg('min_guests')::integer)
  AND NOT EXISTS (
      SELECT 1
      FROM unnest(@amenity_codes::text[]) AS want(code)
      WHERE NOT EXISTS (
          SELECT 1
          FROM room_amenities ra
          JOIN amenities a ON a.id = ra.amenity_id
          WHERE ra.room_id = r.id AND a.code = want.code
      )
  )
  AND (cardinality(@room_types::text[]) = 0 OR r.room_type = ANY(@room_types::text[]))
  AND (NOT @needs_hourly::boolean OR EXISTS (
      SELECT 1 FROM room_combo_prices c
      WHERE c.room_id = r.id AND COALESCE(c.two_hours_vnd, c.three_hours_vnd, c.four_hours_vnd, c.six_hours_vnd, c.seven_hours_vnd) IS NOT NULL
  ))
  AND (NOT @needs_overnight::boolean OR EXISTS (
      SELECT 1 FROM room_combo_prices c WHERE c.room_id = r.id AND c.overnight_vnd IS NOT NULL
  ))
  AND (sqlc.narg('price_min')::bigint IS NULL OR (
      SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id
  ) >= sqlc.narg('price_min')::bigint)
  AND (sqlc.narg('price_max')::bigint IS NULL OR (
      SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id
  ) < sqlc.narg('price_max')::bigint)
  AND (sqlc.narg('free_from')::timestamptz IS NULL OR NOT EXISTS (
      SELECT 1 FROM room_occupancies o
      WHERE o.room_id = r.id AND o.active
        AND o.start_at < sqlc.narg('free_to')::timestamptz
        AND o.end_at > sqlc.narg('free_from')::timestamptz
  ));

-- name: ListRooms :many
SELECT
    -- Phòng kín trong khoảng khách chọn vẫn được liệt kê, và xếp sau phòng còn trống (ORDER BY booked).
    -- Khi không truyền khoảng, so sánh với NULL cho false nên mọi phòng là còn trống.
    EXISTS (
        SELECT 1 FROM room_occupancies o
        WHERE o.room_id = r.id AND o.active
          AND o.start_at < sqlc.narg('free_to')::timestamptz
          AND o.end_at > sqlc.narg('free_from')::timestamptz
    ) AS booked,
    r.id,
    r.slug,
    r.code,
    r.room_type,
    r.name,
    r.max_guests,
    r.area_m2,
    b.slug AS branch_slug,
    b.name AS branch_name,
    b.district AS branch_district,
    (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS nightly_from,
    -- Gói theo giờ ngắn nhất phòng bán; 0 nghĩa là phòng không có combo theo giờ.
    COALESCE((SELECT COALESCE(c.two_hours_vnd, c.three_hours_vnd, c.four_hours_vnd, c.six_hours_vnd, c.seven_hours_vnd)
        FROM room_combo_prices c WHERE c.room_id = r.id), 0)::bigint AS hourly_from,
    COALESCE((SELECT CASE
            WHEN c.two_hours_vnd IS NOT NULL THEN 2
            WHEN c.three_hours_vnd IS NOT NULL THEN 3
            WHEN c.four_hours_vnd IS NOT NULL THEN 4
            WHEN c.six_hours_vnd IS NOT NULL THEN 6
            WHEN c.seven_hours_vnd IS NOT NULL THEN 7
        END
        FROM room_combo_prices c WHERE c.room_id = r.id), 0)::integer AS hourly_from_hours
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.is_active
  AND b.is_active
  AND EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base')
  AND (sqlc.narg('branch_slug')::text IS NULL OR b.slug = sqlc.narg('branch_slug')::text)
  AND (sqlc.narg('min_guests')::integer IS NULL OR r.max_guests >= sqlc.narg('min_guests')::integer)
  AND NOT EXISTS (
      SELECT 1
      FROM unnest(@amenity_codes::text[]) AS want(code)
      WHERE NOT EXISTS (
          SELECT 1
          FROM room_amenities ra
          JOIN amenities a ON a.id = ra.amenity_id
          WHERE ra.room_id = r.id AND a.code = want.code
      )
  )
  AND (cardinality(@room_types::text[]) = 0 OR r.room_type = ANY(@room_types::text[]))
  AND (NOT @needs_hourly::boolean OR EXISTS (
      SELECT 1 FROM room_combo_prices c
      WHERE c.room_id = r.id AND COALESCE(c.two_hours_vnd, c.three_hours_vnd, c.four_hours_vnd, c.six_hours_vnd, c.seven_hours_vnd) IS NOT NULL
  ))
  AND (NOT @needs_overnight::boolean OR EXISTS (
      SELECT 1 FROM room_combo_prices c WHERE c.room_id = r.id AND c.overnight_vnd IS NOT NULL
  ))
  AND (sqlc.narg('price_min')::bigint IS NULL OR (
      SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id
  ) >= sqlc.narg('price_min')::bigint)
  AND (sqlc.narg('price_max')::bigint IS NULL OR (
      SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id
  ) < sqlc.narg('price_max')::bigint)
ORDER BY
    booked,
    CASE WHEN @sort::text = 'gia-giam' THEN (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id) END DESC NULLS LAST,
    CASE WHEN @sort::text = 'rong-nhat' THEN r.area_m2 END DESC NULLS LAST,
    (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id) ASC NULLS LAST,
    r.id ASC
LIMIT @page_size::integer
OFFSET @page_offset::integer;

-- name: ListFeaturedRooms :many
SELECT
    r.id,
    r.slug,
    r.code,
    r.room_type,
    r.name,
    r.max_guests,
    r.area_m2,
    b.slug AS branch_slug,
    b.name AS branch_name,
    b.district AS branch_district,
    (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS nightly_from,
    -- Gói theo giờ ngắn nhất phòng bán; 0 nghĩa là phòng không có combo theo giờ.
    COALESCE((SELECT COALESCE(c.two_hours_vnd, c.three_hours_vnd, c.four_hours_vnd, c.six_hours_vnd, c.seven_hours_vnd)
        FROM room_combo_prices c WHERE c.room_id = r.id), 0)::bigint AS hourly_from,
    COALESCE((SELECT CASE
            WHEN c.two_hours_vnd IS NOT NULL THEN 2
            WHEN c.three_hours_vnd IS NOT NULL THEN 3
            WHEN c.four_hours_vnd IS NOT NULL THEN 4
            WHEN c.six_hours_vnd IS NOT NULL THEN 6
            WHEN c.seven_hours_vnd IS NOT NULL THEN 7
        END
        FROM room_combo_prices c WHERE c.room_id = r.id), 0)::integer AS hourly_from_hours
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.is_active
  AND b.is_active
  AND EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base')
  AND r.is_featured
ORDER BY r.sort_order, r.id
-- Trang chủ chỉ hiện tối đa 6 thẻ (hai hàng trên máy tính).
LIMIT 6;

-- name: GetRoomBySlug :one
SELECT
    r.id,
    r.slug,
    r.code,
    r.room_type,
    r.name,
    r.description,
    r.max_guests,
    r.area_m2,
    r.floor,
    r.rules,
    r.cancellation_summary,
    b.slug AS branch_slug,
    b.name AS branch_name,
    b.district AS branch_district,
    b.address AS branch_address,
    b.map_url AS branch_map_url,
    b.lat AS branch_lat,
    b.lng AS branch_lng
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.slug = @slug::text
  AND r.is_active
  AND b.is_active
  AND EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base');

-- name: ListRoomImages :many
SELECT room_id, storage_key, alt
FROM room_images
WHERE room_id = ANY(@room_ids::uuid[])
ORDER BY room_id, sort_order, id;

-- name: ListRoomAmenities :many
SELECT ra.room_id, a.code, a.name, a.is_highlight
FROM room_amenities ra
JOIN amenities a ON a.id = ra.amenity_id
WHERE ra.room_id = ANY(@room_ids::uuid[])
ORDER BY ra.room_id, a.sort_order, a.id;

-- name: ListRoomPriceRules :many
SELECT room_id, night_vnd, label
FROM price_rules
WHERE room_id = ANY(@room_ids::uuid[])
ORDER BY room_id, priority, id;

-- name: ListSettings :many
SELECT key, value
FROM settings;

-- name: FindPublicRoomID :one
SELECT r.id
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.slug = @slug::text
  AND r.is_active
  AND b.is_active
  AND EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base');

-- name: ListActiveOccupancies :many
SELECT start_at, end_at
FROM room_occupancies
WHERE room_id = @room_id::uuid
  AND active
  AND start_at < @until_at::timestamptz
  AND end_at > @since_at::timestamptz
ORDER BY start_at;

-- name: ListPriceRules :many
SELECT
    p.room_id,
    p.kind,
    p.weekdays,
    p.date_from,
    p.date_to,
    p.night_vnd,
    p.priority
FROM price_rules p
WHERE p.room_id = @room_id::uuid OR p.room_id IS NULL
ORDER BY p.id;

-- name: ListAdminBranches :many
-- Mọi cơ sở, kể cả cơ sở đang ẩn, cho màn quản trị.
SELECT slug, name, district, address, map_url, is_active
FROM branches
ORDER BY name, id;

-- name: InsertBranch :exec
INSERT INTO branches (slug, name, district, address, map_url, is_active)
VALUES (@slug::text, @name::text, @district::text, @address::text, sqlc.narg('map_url')::text, @is_active::boolean);

-- name: UpdateBranch :execrows
UPDATE branches
SET name = @name::text,
    district = @district::text,
    address = @address::text,
    map_url = sqlc.narg('map_url')::text,
    is_active = @is_active::boolean,
    updated_at = now()
WHERE slug = @slug::text;

-- name: FindBranchID :one
SELECT id FROM branches WHERE slug = @slug::text;

-- name: ListAdminRooms :many
-- Mọi phòng, kể cả phòng đang ẩn, kèm giá chung (quy tắc base không theo thứ, không theo ngày).
SELECT r.slug, b.slug AS branch_slug, r.code, r.room_type, r.name, r.description, r.max_guests, r.included_guests,
       r.extra_guest_fee_vnd, r.is_active, p.night_vnd,
       c.two_hours_vnd, c.three_hours_vnd, c.four_hours_vnd, c.six_hours_vnd, c.seven_hours_vnd,
       c.overnight_vnd, c.extra_hour_vnd,
       (SELECT count(*)::int FROM room_images i WHERE i.room_id = r.id) AS image_count
FROM rooms r
JOIN branches b ON b.id = r.branch_id
LEFT JOIN room_combo_prices c ON c.room_id = r.id
LEFT JOIN price_rules p
    ON p.room_id = r.id AND p.kind = 'base' AND p.weekdays IS NULL
   AND p.date_from IS NULL AND p.date_to IS NULL AND p.priority = 0
ORDER BY b.name, r.code, r.id;

-- name: InsertRoom :one
INSERT INTO rooms (branch_id, slug, code, room_type, name, description, max_guests, included_guests, extra_guest_fee_vnd, is_active)
VALUES (@branch_id::bigint, @slug::text, @code::text, @room_type::text, @name::text, @description::text,
        @max_guests::integer, @included_guests::integer, @extra_guest_fee_vnd::bigint, @is_active::boolean)
RETURNING id;

-- name: UpdateRoom :execrows
UPDATE rooms
SET code = @code::text,
    room_type = @room_type::text,
    name = @name::text,
    description = @description::text,
    max_guests = @max_guests::integer,
    included_guests = @included_guests::integer,
    extra_guest_fee_vnd = @extra_guest_fee_vnd::bigint,
    is_active = @is_active::boolean,
    updated_at = now()
WHERE slug = @slug::text;

-- name: FindRoomID :one
SELECT id FROM rooms WHERE slug = @slug::text;

-- name: UpdateBasePriceRule :execrows
-- Không đụng hour_first_vnd, hour_next_vnd: dữ liệu giá giờ cũ được giữ nguyên.
UPDATE price_rules
SET night_vnd = @night_vnd::bigint,
    updated_at = now()
WHERE room_id = @room_id::uuid AND kind = 'base' AND weekdays IS NULL
  AND date_from IS NULL AND date_to IS NULL AND priority = 0;

-- name: InsertBasePriceRule :exec
INSERT INTO price_rules (room_id, kind, night_vnd, priority, label)
VALUES (@room_id::uuid, 'base', @night_vnd::bigint, 0, 'Giá chung');

-- name: GetRoomComboPrices :one
SELECT two_hours_vnd, three_hours_vnd, four_hours_vnd, six_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd
FROM room_combo_prices
WHERE room_id = @room_id::uuid;

-- name: UpsertRoomComboPrices :exec
-- Giá 0 nghĩa là không bán, lưu thành NULL.
INSERT INTO room_combo_prices (
    room_id, two_hours_vnd, three_hours_vnd, four_hours_vnd, six_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd
) VALUES (
    @room_id::uuid,
    NULLIF(@two_hours_vnd::bigint, 0),
    NULLIF(@three_hours_vnd::bigint, 0),
    NULLIF(@four_hours_vnd::bigint, 0),
    NULLIF(@six_hours_vnd::bigint, 0),
    NULLIF(@seven_hours_vnd::bigint, 0),
    NULLIF(@overnight_vnd::bigint, 0),
    NULLIF(@extra_hour_vnd::bigint, 0)
)
ON CONFLICT (room_id) DO UPDATE
SET two_hours_vnd = excluded.two_hours_vnd,
    three_hours_vnd = excluded.three_hours_vnd,
    four_hours_vnd = excluded.four_hours_vnd,
    six_hours_vnd = excluded.six_hours_vnd,
    seven_hours_vnd = excluded.seven_hours_vnd,
    overnight_vnd = excluded.overnight_vnd,
    extra_hour_vnd = excluded.extra_hour_vnd,
    updated_at = now();

-- name: ListRoomImagesByRoomID :many
SELECT id, storage_key, alt, sort_order
FROM room_images
WHERE room_id = @room_id::uuid
ORDER BY sort_order, id;

-- name: NextRoomImageSortOrder :one
SELECT (COALESCE(MAX(sort_order), -1) + 1)::integer
FROM room_images
WHERE room_id = @room_id::uuid;

-- name: InsertRoomImage :one
INSERT INTO room_images (room_id, storage_key, alt, sort_order)
VALUES (@room_id::uuid, @storage_key::text, @alt::text, @sort_order::integer)
RETURNING id;

-- name: FindRoomImageKey :one
SELECT storage_key FROM room_images
WHERE id = @id::bigint AND room_id = @room_id::uuid;

-- name: DeleteRoomImage :execrows
DELETE FROM room_images
WHERE id = @id::bigint AND room_id = @room_id::uuid;

-- name: UpdateRoomImageSortOrder :execrows
UPDATE room_images
SET sort_order = @sort_order::integer
WHERE id = @id::bigint AND room_id = @room_id::uuid;
