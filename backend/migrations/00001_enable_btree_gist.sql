-- +goose Up
-- Cần cho exclusion constraint chống trùng lịch ở giai đoạn 3.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- +goose Down
DROP EXTENSION IF EXISTS btree_gist;
