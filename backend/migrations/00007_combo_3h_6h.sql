-- +goose Up
-- Combo 3h, 6h và gói theo từng phòng (docs/design.md mục 11, việc 3.13). Giá để trống là phòng không bán gói đó.

ALTER TABLE room_combo_prices
    ADD COLUMN three_hours_vnd bigint CHECK (three_hours_vnd > 0),
    ADD COLUMN six_hours_vnd   bigint CHECK (six_hours_vnd > 0),
    ALTER COLUMN two_hours_vnd DROP NOT NULL,
    ALTER COLUMN four_hours_vnd DROP NOT NULL,
    ALTER COLUMN seven_hours_vnd DROP NOT NULL,
    ALTER COLUMN overnight_vnd DROP NOT NULL,
    ALTER COLUMN extra_hour_vnd DROP NOT NULL,
    -- Có combo theo giờ thì phải có giá thêm giờ, không thì không báo được giá khoảng dài hơn gói.
    ADD CONSTRAINT room_combo_prices_extra_hour_check CHECK (
        extra_hour_vnd IS NOT NULL
        OR num_nonnulls(two_hours_vnd, three_hours_vnd, four_hours_vnd, six_hours_vnd, seven_hours_vnd) = 0
    );

-- +goose Down
-- Lỗi nếu còn phòng để trống một giá cũ: không tự đặt giá thay chủ nhà.
ALTER TABLE room_combo_prices
    DROP CONSTRAINT room_combo_prices_extra_hour_check,
    ALTER COLUMN two_hours_vnd SET NOT NULL,
    ALTER COLUMN four_hours_vnd SET NOT NULL,
    ALTER COLUMN seven_hours_vnd SET NOT NULL,
    ALTER COLUMN overnight_vnd SET NOT NULL,
    ALTER COLUMN extra_hour_vnd SET NOT NULL,
    DROP COLUMN three_hours_vnd,
    DROP COLUMN six_hours_vnd;
