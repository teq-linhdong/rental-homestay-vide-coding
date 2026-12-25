-- +goose Up
-- Giá giờ đầu và giờ tiếp theo phải cùng có hoặc cùng bỏ trống (docs/design.md mục 11, việc 3.11).
-- Phòng chỉ có một giá giờ thì không đủ để báo giá theo giờ, nên database chặn trường hợp đó.
ALTER TABLE price_rules
    ADD CONSTRAINT price_rules_hour_pair CHECK ((hour_first_vnd IS NULL) = (hour_next_vnd IS NULL));

-- +goose Down
ALTER TABLE price_rules
    DROP CONSTRAINT IF EXISTS price_rules_hour_pair;
