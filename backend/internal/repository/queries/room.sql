-- name: ListBranches :many
SELECT slug, name, district, address, map_url, lat, lng
FROM branches
WHERE is_active
ORDER BY sort_order, id;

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
  AND EXISTS (
      SELECT 1 FROM price_rules p
      WHERE p.room_id = r.id AND p.kind = 'base' AND p.hour_first_vnd IS NOT NULL
  )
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
    r.name,
    r.max_guests,
    r.area_m2,
    b.slug AS branch_slug,
    b.name AS branch_name,
    b.district AS branch_district,
    (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS nightly_from,
    (SELECT min(p.hour_first_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS hourly_from
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.is_active
  AND b.is_active
  AND EXISTS (
      SELECT 1 FROM price_rules p
      WHERE p.room_id = r.id AND p.kind = 'base' AND p.hour_first_vnd IS NOT NULL
  )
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
    r.name,
    r.max_guests,
    r.area_m2,
    b.slug AS branch_slug,
    b.name AS branch_name,
    b.district AS branch_district,
    (SELECT min(p.night_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS nightly_from,
    (SELECT min(p.hour_first_vnd) FROM price_rules p WHERE p.room_id = r.id)::bigint AS hourly_from
FROM rooms r
JOIN branches b ON b.id = r.branch_id
WHERE r.is_active
  AND b.is_active
  AND EXISTS (
      SELECT 1 FROM price_rules p
      WHERE p.room_id = r.id AND p.kind = 'base' AND p.hour_first_vnd IS NOT NULL
  )
  AND r.is_featured
ORDER BY r.sort_order, r.id;

-- name: GetRoomBySlug :one
SELECT
    r.id,
    r.slug,
    r.code,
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
  AND EXISTS (
      SELECT 1 FROM price_rules p
      WHERE p.room_id = r.id AND p.kind = 'base' AND p.hour_first_vnd IS NOT NULL
  );

-- name: ListRoomImages :many
SELECT room_id, storage_key, alt
FROM room_images
WHERE room_id = ANY(@room_ids::bigint[])
ORDER BY room_id, sort_order, id;

-- name: ListRoomAmenities :many
SELECT ra.room_id, a.code, a.name, a.is_highlight
FROM room_amenities ra
JOIN amenities a ON a.id = ra.amenity_id
WHERE ra.room_id = ANY(@room_ids::bigint[])
ORDER BY ra.room_id, a.sort_order, a.id;

-- name: ListRoomPriceRules :many
SELECT room_id, kind, night_vnd, hour_first_vnd, hour_next_vnd, label
FROM price_rules
WHERE room_id = ANY(@room_ids::bigint[])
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
  AND EXISTS (
      SELECT 1 FROM price_rules p
      WHERE p.room_id = r.id AND p.kind = 'base' AND p.hour_first_vnd IS NOT NULL
  );

-- name: ListActiveOccupancies :many
SELECT start_at, end_at
FROM room_occupancies
WHERE room_id = @room_id::bigint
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
    p.hour_first_vnd,
    p.hour_next_vnd,
    p.priority
FROM price_rules p
WHERE p.room_id = @room_id::bigint OR p.room_id IS NULL
ORDER BY p.id;
