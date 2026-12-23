-- +goose Up
-- Schema giai đoạn 3 (việc 3.0a). Theo docs/design.md mục 10.
-- Tiền là số nguyên VND, ngày ở là date, mốc hệ thống là timestamptz (UTC).

CREATE TABLE branches (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug       text        NOT NULL UNIQUE,
    name       text        NOT NULL,
    address    text        NOT NULL,
    map_url    text,
    is_active  boolean     NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rooms (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_id           bigint      NOT NULL REFERENCES branches (id),
    slug                text        NOT NULL UNIQUE,
    code                text        NOT NULL,
    name                text        NOT NULL,
    description         text        NOT NULL DEFAULT '',
    max_guests          integer     NOT NULL CHECK (max_guests > 0),
    included_guests     integer     NOT NULL CHECK (included_guests > 0),
    extra_guest_fee_vnd bigint      NOT NULL DEFAULT 0 CHECK (extra_guest_fee_vnd >= 0),
    is_active           boolean     NOT NULL DEFAULT true,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    CHECK (included_guests <= max_guests),
    UNIQUE (branch_id, code)
);
CREATE INDEX rooms_branch_id_idx ON rooms (branch_id);

CREATE TABLE room_images (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id     bigint      NOT NULL REFERENCES rooms (id),
    storage_key text        NOT NULL UNIQUE,
    alt         text        NOT NULL DEFAULT '',
    sort_order  integer     NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX room_images_room_id_idx ON room_images (room_id, sort_order);

CREATE TABLE amenities (
    id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code text NOT NULL UNIQUE,
    name text NOT NULL
);

CREATE TABLE room_amenities (
    room_id    bigint NOT NULL REFERENCES rooms (id),
    amenity_id bigint NOT NULL REFERENCES amenities (id),
    PRIMARY KEY (room_id, amenity_id)
);

-- Giá theo đêm; giá theo giờ là tùy chọn, dùng khi phòng cho thuê theo giờ.
-- room_id null nghĩa là áp dụng cho mọi phòng. priority cao hơn thắng khi trùng ngày.
CREATE TABLE price_rules (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id         bigint REFERENCES rooms (id),
    kind            text    NOT NULL CHECK (kind IN ('base', 'weekend', 'holiday', 'peak')),
    weekdays        smallint[] CHECK (weekdays IS NULL OR weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]),
    date_from       date,
    date_to         date,
    night_vnd       bigint  NOT NULL CHECK (night_vnd >= 0),
    hour_first_vnd  bigint  CHECK (hour_first_vnd IS NULL OR hour_first_vnd >= 0),
    hour_next_vnd   bigint  CHECK (hour_next_vnd IS NULL OR hour_next_vnd >= 0),
    priority        integer NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    CHECK (date_from IS NULL OR date_to IS NULL OR date_from <= date_to)
);
CREATE INDEX price_rules_room_id_idx ON price_rules (room_id);

CREATE TABLE admin_users (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email           text        NOT NULL UNIQUE,
    password_hash   text        NOT NULL,
    role            text        NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
    is_active       boolean     NOT NULL DEFAULT true,
    failed_attempts integer     NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    locked_until    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_sessions (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_user_id bigint      NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
    token_hash    text        NOT NULL UNIQUE,
    expires_at    timestamptz NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_sessions_admin_user_id_idx ON admin_sessions (admin_user_id);

-- Đơn đặt phòng. Giá được chốt tại lúc đặt trong booking_price_lines.
-- Đơn đêm dùng check_in/check_out; đơn giờ dùng start_hour/hours. start_at/end_at là khoảng UTC đã đổi,
-- khớp với room_occupancies.
CREATE TABLE bookings (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code             text        NOT NULL UNIQUE CHECK (code ~ '^HH-[A-Z0-9]{6}$'),
    room_id          bigint      NOT NULL REFERENCES rooms (id),
    stay_kind        text        NOT NULL CHECK (stay_kind IN ('night', 'hour')),
    booking_date     date        NOT NULL,
    check_in         date,
    check_out        date,
    start_hour       smallint    CHECK (start_hour BETWEEN 0 AND 23),
    hours            smallint    CHECK (hours >= 2 AND hours <= 24),
    start_at         timestamptz NOT NULL,
    end_at           timestamptz NOT NULL,
    guests           integer     NOT NULL CHECK (guests > 0),
    customer_name    text        NOT NULL,
    customer_phone   text        NOT NULL,
    customer_email   text        NOT NULL,
    note             text        NOT NULL DEFAULT '',
    total_vnd        bigint      NOT NULL CHECK (total_vnd >= 0),
    status           text        NOT NULL CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'expired', 'completed')),
    idempotency_key  text        NOT NULL UNIQUE,
    hold_expires_at  timestamptz,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now(),
    CHECK (end_at > start_at),
    CHECK (
        (stay_kind = 'night' AND check_in IS NOT NULL AND check_out IS NOT NULL AND check_out > check_in
            AND start_hour IS NULL AND hours IS NULL)
        OR
        (stay_kind = 'hour' AND start_hour IS NOT NULL AND hours IS NOT NULL
            AND check_in IS NULL AND check_out IS NULL)
    ),
    CHECK (status <> 'pending' OR hold_expires_at IS NOT NULL)
);
CREATE INDEX bookings_room_id_status_idx ON bookings (room_id, status);
CREATE INDEX bookings_status_hold_idx ON bookings (status, hold_expires_at);
CREATE INDEX bookings_customer_phone_idx ON bookings (customer_phone);

-- Chỗ chiếm lịch, dùng chung cho đơn và ngày khóa. Chống trùng lịch bằng exclusion constraint,
-- chỉ tính các dòng còn active (đơn bị hủy, từ chối, hết hạn thì active = false).
CREATE TABLE room_occupancies (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id      bigint      NOT NULL REFERENCES rooms (id),
    booking_id   bigint      UNIQUE REFERENCES bookings (id),
    block_reason text,
    start_at     timestamptz NOT NULL,
    end_at       timestamptz NOT NULL,
    active       boolean     NOT NULL DEFAULT true,
    created_at   timestamptz NOT NULL DEFAULT now(),
    CHECK (end_at > start_at),
    EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_at, end_at, '[)') WITH &&
    ) WHERE (active)
);

CREATE TABLE booking_price_lines (
    booking_id bigint  NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    line_no    smallint NOT NULL CHECK (line_no > 0),
    stay_date  date    NOT NULL,
    amount_vnd bigint  NOT NULL CHECK (amount_vnd >= 0),
    PRIMARY KEY (booking_id, line_no)
);

CREATE TABLE booking_status_history (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id    bigint      NOT NULL REFERENCES bookings (id),
    admin_user_id bigint      REFERENCES admin_users (id),
    from_status   text,
    to_status     text        NOT NULL CHECK (to_status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'expired', 'completed')),
    reason        text,
    changed_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_status_history_booking_id_idx ON booking_status_history (booking_id, changed_at);

-- Đếm lần gửi đơn để chống spam. Băm IP; số điện thoại lưu đầy đủ để tra cứu.
CREATE TABLE booking_submissions (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ip_hash    text        NOT NULL,
    phone      text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_submissions_ip_hash_idx ON booking_submissions (ip_hash, created_at);
CREATE INDEX booking_submissions_phone_idx ON booking_submissions (phone, created_at);

-- Thông báo được ghi cùng lúc với đơn, gửi sau; lỗi dịch vụ email không làm mất đơn.
CREATE TABLE notifications (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id      bigint      REFERENCES bookings (id),
    channel         text        NOT NULL DEFAULT 'email' CHECK (channel IN ('email')),
    recipient       text        NOT NULL,
    kind            text        NOT NULL,
    payload         jsonb       NOT NULL DEFAULT '{}'::jsonb,
    status          text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    attempts        integer     NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    last_error      text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    sent_at         timestamptz
);
CREATE INDEX notifications_status_next_idx ON notifications (status, next_attempt_at);

CREATE TABLE audit_events (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_user_id bigint      NOT NULL REFERENCES admin_users (id),
    entity        text        NOT NULL,
    entity_id     text        NOT NULL,
    action        text        NOT NULL,
    before        jsonb,
    after         jsonb,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_entity_idx ON audit_events (entity, entity_id, created_at);

-- Cấu hình toàn hệ thống. Giá trị lưu dạng chuỗi, code đọc theo kiểu của từng khóa.
CREATE TABLE settings (
    key         text PRIMARY KEY,
    value       text        NOT NULL,
    description text        NOT NULL DEFAULT '',
    updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO settings (key, value, description) VALUES
    ('hourly_open_hour', '8', 'Giờ mở cửa cho thuê theo giờ (0 đến 23)'),
    ('hourly_close_hour', '22', 'Giờ đóng cửa cho thuê theo giờ (0 đến 24)'),
    ('hourly_min_hours', '2', 'Số giờ thuê tối thiểu'),
    ('check_in_hour', '14', 'Giờ nhận phòng của đơn đêm'),
    ('check_out_hour', '12', 'Giờ trả phòng của đơn đêm'),
    ('hold_hours', '12', 'Số giờ giữ chỗ cho đơn chờ duyệt');

-- +goose Down
DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS audit_events;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS booking_submissions;
DROP TABLE IF EXISTS booking_status_history;
DROP TABLE IF EXISTS booking_price_lines;
DROP TABLE IF EXISTS room_occupancies;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS admin_sessions;
DROP TABLE IF EXISTS admin_users;
DROP TABLE IF EXISTS price_rules;
DROP TABLE IF EXISTS room_amenities;
DROP TABLE IF EXISTS amenities;
DROP TABLE IF EXISTS room_images;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS branches;
