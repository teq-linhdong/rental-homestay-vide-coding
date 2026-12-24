-- name: CreateAdmin :one
INSERT INTO admin_users (email, password_hash)
VALUES (@email, @password_hash)
RETURNING id;

-- name: FindAdminByEmail :one
SELECT id, email, password_hash, is_active, failed_attempts, locked_until
FROM admin_users
WHERE email = @email;

-- name: RecordFailedLogin :exec
UPDATE admin_users
SET failed_attempts = failed_attempts + 1,
    locked_until = CASE
        WHEN failed_attempts + 1 >= @threshold::integer THEN @locked_until::timestamptz
        ELSE locked_until
    END,
    updated_at = now()
WHERE id = @id;

-- name: ResetFailedLogins :exec
UPDATE admin_users
SET failed_attempts = 0,
    locked_until = NULL,
    updated_at = now()
WHERE id = @id;

-- name: CreateAdminSession :exec
INSERT INTO admin_sessions (admin_user_id, token_hash, expires_at)
VALUES (@admin_user_id, @token_hash, @expires_at);

-- name: FindAdminBySessionHash :one
SELECT u.id, u.email
FROM admin_sessions s
JOIN admin_users u ON u.id = s.admin_user_id
WHERE s.token_hash = @token_hash
  AND s.expires_at > @now
  AND u.is_active;

-- name: DeleteAdminSession :exec
DELETE FROM admin_sessions
WHERE token_hash = @token_hash;
