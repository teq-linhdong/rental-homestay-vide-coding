-- name: ExpireOverdueHolds :exec
-- Đơn chờ duyệt quá hạn giữ chỗ chuyển sang hết hạn, ghi lịch và nhả chỗ trong cùng một lệnh.
WITH expired AS (
    UPDATE bookings
    SET status = 'expired', updated_at = @now::timestamptz
    WHERE status = 'pending' AND hold_expires_at <= @now::timestamptz
    RETURNING id
), history AS (
    INSERT INTO booking_status_history (booking_id, from_status, to_status, reason, changed_at)
    SELECT id, 'pending', 'expired', 'hết hạn giữ chỗ', @now::timestamptz FROM expired
)
UPDATE room_occupancies
SET active = false
WHERE booking_id IN (SELECT id FROM expired);

-- name: ListOverdueHoldsForUpdate :many
-- Đơn chờ duyệt quá hạn giữ chỗ, khóa dòng đến khi giao dịch kết thúc để không chạy đua với việc xác nhận của admin.
SELECT
    b.id,
    b.code,
    b.room_id,
    r.name AS room_name,
    b.stay_kind,
    b.booking_date,
    b.check_in,
    b.check_out,
    b.start_hour,
    b.hours,
    b.start_at,
    b.end_at,
    b.guests,
    b.customer_name,
    b.customer_phone,
    b.customer_email,
    b.note,
    b.total_vnd,
    b.status,
    b.idempotency_key,
    b.hold_expires_at
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.status = 'pending' AND b.hold_expires_at <= @now::timestamptz
FOR UPDATE OF b;

-- name: FindBookingByIdempotencyKey :one
SELECT
    b.id,
    b.code,
    b.room_id,
    r.name AS room_name,
    b.stay_kind,
    b.booking_date,
    b.check_in,
    b.check_out,
    b.start_hour,
    b.hours,
    b.start_at,
    b.end_at,
    b.guests,
    b.customer_name,
    b.customer_phone,
    b.customer_email,
    b.note,
    b.total_vnd,
    b.status,
    b.idempotency_key,
    b.hold_expires_at
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.idempotency_key = @idempotency_key;

-- name: FindBookingByCodeAndPhone :one
SELECT
    b.id,
    b.code,
    b.room_id,
    r.name AS room_name,
    b.stay_kind,
    b.booking_date,
    b.check_in,
    b.check_out,
    b.start_hour,
    b.hours,
    b.start_at,
    b.end_at,
    b.guests,
    b.customer_name,
    b.customer_phone,
    b.customer_email,
    b.note,
    b.total_vnd,
    b.status,
    b.idempotency_key,
    b.hold_expires_at
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.code = @code AND b.customer_phone = @phone;

-- name: CountSubmissionsByIP :one
SELECT count(*)::bigint FROM booking_submissions
WHERE ip_hash = @ip_hash AND created_at >= @since::timestamptz;

-- name: CountSubmissionsByPhone :one
SELECT count(*)::bigint FROM booking_submissions
WHERE phone = @phone AND created_at >= @since::timestamptz;

-- name: CountPendingBookingsByPhone :one
SELECT count(*)::bigint FROM bookings
WHERE customer_phone = @phone AND status = 'pending';

-- name: InsertBookingSubmission :exec
INSERT INTO booking_submissions (ip_hash, phone, created_at)
VALUES (@ip_hash, @phone, @created_at::timestamptz);

-- name: InsertBooking :one
INSERT INTO bookings (
    code, room_id, stay_kind, booking_date, check_in, check_out, start_hour, hours,
    start_at, end_at, guests, customer_name, customer_phone, customer_email, note,
    total_vnd, status, idempotency_key, hold_expires_at
) VALUES (
    @code, @room_id, @stay_kind, @booking_date, sqlc.narg('check_in')::date, sqlc.narg('check_out')::date,
    sqlc.narg('start_hour')::smallint, sqlc.narg('hours')::smallint,
    @start_at::timestamptz, @end_at::timestamptz, @guests, @customer_name, @customer_phone, @customer_email,
    @note, @total_vnd, 'pending', @idempotency_key, @hold_expires_at::timestamptz
)
RETURNING id;

-- name: InsertBookingPriceLine :exec
INSERT INTO booking_price_lines (booking_id, line_no, stay_date, amount_vnd)
VALUES (@booking_id, @line_no, @stay_date::date, @amount_vnd);

-- name: InsertBookingPendingHistory :exec
INSERT INTO booking_status_history (booking_id, from_status, to_status)
VALUES (@booking_id, NULL, 'pending');

-- name: InsertBookingOccupancy :exec
INSERT INTO room_occupancies (room_id, booking_id, start_at, end_at, active)
VALUES (@room_id, @booking_id, @start_at::timestamptz, @end_at::timestamptz, true);

-- name: LockBookingKey :exec
-- Khóa tư vấn trong giao dịch, để các yêu cầu cùng IP hoặc cùng số điện thoại đếm giới hạn lần lượt.
SELECT pg_advisory_xact_lock(hashtextextended(@key::text, 0));

-- name: CountAdminBookings :one
SELECT count(*)::bigint
FROM bookings b
JOIN rooms r ON r.id = b.room_id
JOIN branches br ON br.id = r.branch_id
WHERE (sqlc.narg('status')::text IS NULL OR b.status = sqlc.narg('status')::text)
  AND (sqlc.narg('branch')::text IS NULL OR br.slug = sqlc.narg('branch')::text);

-- name: ListAdminBookings :many
SELECT
    b.code,
    b.status,
    r.name AS room_name,
    b.stay_kind,
    b.booking_date,
    b.check_in,
    b.check_out,
    b.start_hour,
    b.hours,
    b.customer_name,
    b.created_at
FROM bookings b
JOIN rooms r ON r.id = b.room_id
JOIN branches br ON br.id = r.branch_id
WHERE (sqlc.narg('status')::text IS NULL OR b.status = sqlc.narg('status')::text)
  AND (sqlc.narg('branch')::text IS NULL OR br.slug = sqlc.narg('branch')::text)
ORDER BY b.created_at DESC, b.id DESC
LIMIT @page_size::int OFFSET @page_offset::int;

-- name: FindAdminBookingByCode :one
SELECT
    b.id,
    b.code,
    b.room_id,
    r.name AS room_name,
    br.name AS branch_name,
    b.stay_kind,
    b.booking_date,
    b.check_in,
    b.check_out,
    b.start_hour,
    b.hours,
    b.start_at,
    b.end_at,
    b.guests,
    b.customer_name,
    b.customer_phone,
    b.customer_email,
    b.note,
    b.total_vnd,
    b.status,
    b.idempotency_key,
    b.hold_expires_at,
    b.created_at,
    b.updated_at
FROM bookings b
JOIN rooms r ON r.id = b.room_id
JOIN branches br ON br.id = r.branch_id
WHERE b.code = @code;

-- name: UpdateBookingStatus :execrows
-- Chỉ đổi khi trạng thái còn đúng như admin đã thấy; không khớp dòng nào nghĩa là đã có thay đổi khác.
UPDATE bookings
SET status = @to_status, updated_at = @now::timestamptz
WHERE id = @id AND status = @from_status;

-- name: ReleaseBookingOccupancy :exec
UPDATE room_occupancies SET active = false WHERE booking_id = @booking_id;

-- name: InsertAdminBookingHistory :exec
INSERT INTO booking_status_history (booking_id, admin_user_id, from_status, to_status, reason, changed_at)
VALUES (@booking_id, @admin_user_id, @from_status, @to_status, sqlc.narg('reason')::text, @changed_at::timestamptz);

-- name: InsertAuditEvent :exec
INSERT INTO audit_events (admin_user_id, entity, entity_id, action, before, after, created_at)
VALUES (
    @admin_user_id, @entity, @entity_id, @action,
    sqlc.narg('before')::jsonb, sqlc.narg('after')::jsonb, @created_at::timestamptz
);

-- name: ListBookingStatusHistory :many
SELECT h.from_status, h.to_status, h.reason, a.email AS admin_email, h.changed_at
FROM booking_status_history h
LEFT JOIN admin_users a ON a.id = h.admin_user_id
WHERE h.booking_id = @booking_id
ORDER BY h.changed_at, h.id;

-- name: InsertRoomBlock :one
-- Khóa lịch do admin tạo: occupancy không gắn đơn. Trùng với đơn hoặc khóa khác bị exclusion constraint chặn.
INSERT INTO room_occupancies (room_id, block_reason, start_at, end_at, active)
VALUES (@room_id, @reason, @start_at::timestamptz, @end_at::timestamptz, true)
RETURNING id;

-- name: ListRoomBlocks :many
SELECT id, block_reason, start_at, end_at
FROM room_occupancies
WHERE room_id = @room_id AND booking_id IS NULL AND active
  AND start_at < @end_at::timestamptz AND end_at > @start_at::timestamptz
ORDER BY start_at;

-- name: FindRoomBlock :one
SELECT id, room_id, block_reason, start_at, end_at
FROM room_occupancies
WHERE id = @id AND booking_id IS NULL AND active;

-- name: DeactivateRoomBlock :execrows
UPDATE room_occupancies SET active = false WHERE id = @id AND booking_id IS NULL AND active;

-- name: ListBookingPriceLinesByBooking :many
SELECT stay_date, amount_vnd
FROM booking_price_lines
WHERE booking_id = @booking_id
ORDER BY line_no;

-- name: FindCalendarBranch :one
SELECT id, slug, name FROM branches WHERE slug = @slug AND is_active;

-- name: ListCalendarRooms :many
SELECT id, slug, name FROM rooms WHERE branch_id = @branch_id AND is_active ORDER BY id;

-- name: ListCalendarOccupancies :many
-- Đơn chờ duyệt và đã xác nhận giữ lịch; khóa của admin không gắn đơn.
SELECT
    o.id,
    r.id AS room_id,
    CASE WHEN o.booking_id IS NULL THEN 'block' ELSE 'booking' END::text AS kind,
    COALESCE(b.code, '')::text AS booking_code,
    COALESCE(b.status, '')::text AS booking_status,
    COALESCE(o.block_reason, '')::text AS block_reason,
    o.start_at,
    o.end_at
FROM room_occupancies o
JOIN rooms r ON r.id = o.room_id
LEFT JOIN bookings b ON b.id = o.booking_id
WHERE r.branch_id = @branch_id
  AND o.active
  AND o.start_at < @until_at::timestamptz
  AND o.end_at > @since_at::timestamptz
  AND (o.booking_id IS NULL OR b.status IN ('pending', 'confirmed'))
ORDER BY o.start_at;

-- name: ListSettingRows :many
SELECT key, value, description, updated_at FROM settings ORDER BY key;

-- name: FindSettingRow :one
SELECT key, value, description, updated_at FROM settings WHERE key = @key;

-- name: UpdateSettingValue :one
UPDATE settings SET value = @value::text, updated_at = now() WHERE key = @key::text
RETURNING key, value, description, updated_at;

-- name: ListHourBookingsOutside :many
-- Đơn theo giờ đang giữ lịch nằm ngoài khung giờ và số giờ tối thiểu mới.
SELECT b.code, b.status, r.name AS room_name
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.stay_kind = 'hour'
  AND b.status IN ('pending', 'confirmed')
  AND (b.start_hour < @open::int OR b.start_hour + b.hours > @close::int OR b.hours < @min_hours::int)
ORDER BY b.start_at, b.id;
