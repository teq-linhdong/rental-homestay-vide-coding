-- name: InsertNotification :exec
INSERT INTO notifications (booking_id, channel, recipient, kind, payload)
VALUES (@booking_id::bigint, 'email', @recipient::text, @kind::text, @payload::jsonb);

-- name: ListActiveAdminEmails :many
SELECT email FROM admin_users WHERE is_active ORDER BY id;

-- name: ClaimDueNotifications :many
-- Nhận việc gửi: đẩy next_attempt_at về sau để worker khác không nhận trùng. Worker chết thì hết hạn và được nhận lại.
UPDATE notifications
SET attempts = attempts + 1,
    next_attempt_at = @lease_until::timestamptz
WHERE id IN (
    SELECT id FROM notifications
    WHERE status = 'pending' AND next_attempt_at <= @now::timestamptz
    ORDER BY next_attempt_at, id
    LIMIT @batch_size::integer
    FOR UPDATE SKIP LOCKED
)
RETURNING id, recipient, kind, payload, attempts;

-- name: MarkNotificationSent :exec
UPDATE notifications
SET status = 'sent', sent_at = @sent_at::timestamptz, last_error = NULL
WHERE id = @id::bigint;

-- name: MarkNotificationFailed :exec
UPDATE notifications
SET status = CASE WHEN @final::boolean THEN 'failed' ELSE 'pending' END,
    next_attempt_at = @next_attempt_at::timestamptz,
    last_error = sqlc.narg('last_error')::text
WHERE id = @id::bigint;
