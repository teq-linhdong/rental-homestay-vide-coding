-- +goose Up
-- Đặt theo combo (docs/design.md mục 11, việc 3.12).

-- Giá combo của từng phòng. Phòng chỉ hiện cho khách khi có dòng ở đây.
CREATE TABLE room_combo_prices (
    room_id         bigint PRIMARY KEY REFERENCES rooms (id),
    two_hours_vnd   bigint      NOT NULL CHECK (two_hours_vnd > 0),
    four_hours_vnd  bigint      NOT NULL CHECK (four_hours_vnd > 0),
    seven_hours_vnd bigint      NOT NULL CHECK (seven_hours_vnd > 0),
    overnight_vnd   bigint      NOT NULL CHECK (overnight_vnd > 0),
    extra_hour_vnd  bigint      NOT NULL CHECK (extra_hour_vnd > 0),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Phòng đang có nhận bảng giá ban đầu, admin sửa sau.
INSERT INTO room_combo_prices (room_id, two_hours_vnd, four_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd)
SELECT id, 390000, 510000, 760000, 810000, 80000 FROM rooms;

-- Combo đêm là loại đơn riêng: check_out là ngày hôm sau của check_in.
ALTER TABLE bookings
    DROP CONSTRAINT bookings_stay_kind_check,
    DROP CONSTRAINT bookings_check1,
    ADD CONSTRAINT bookings_stay_kind_check CHECK (stay_kind IN ('night', 'hour', 'overnight')),
    ADD CONSTRAINT bookings_stay_fields_check CHECK (
        (stay_kind = 'night' AND check_in IS NOT NULL AND check_out IS NOT NULL AND check_out > check_in
            AND start_hour IS NULL AND hours IS NULL)
        OR
        (stay_kind = 'overnight' AND check_in IS NOT NULL AND check_out IS NOT NULL AND check_out = check_in + 1
            AND start_hour IS NULL AND hours IS NULL)
        OR
        (stay_kind = 'hour' AND start_hour IS NOT NULL AND hours IS NOT NULL
            AND check_in IS NULL AND check_out IS NULL)
    );

-- +goose Down
-- Lỗi nếu còn đơn combo đêm: không xóa đơn của khách để hạ phiên bản.
ALTER TABLE bookings
    DROP CONSTRAINT bookings_stay_kind_check,
    DROP CONSTRAINT bookings_stay_fields_check,
    ADD CONSTRAINT bookings_stay_kind_check CHECK (stay_kind IN ('night', 'hour')),
    ADD CONSTRAINT bookings_check1 CHECK (
        (stay_kind = 'night' AND check_in IS NOT NULL AND check_out IS NOT NULL AND check_out > check_in
            AND start_hour IS NULL AND hours IS NULL)
        OR
        (stay_kind = 'hour' AND start_hour IS NOT NULL AND hours IS NOT NULL
            AND check_in IS NULL AND check_out IS NULL)
    );
DROP TABLE IF EXISTS room_combo_prices;
