-- +goose Up
-- Bỏ cột role của admin_users: admin chỉ có một vai trò, không phân quyền (docs/design.md mục 12, 2026-12-24).
-- Bảng 00002 đã merge nên không sửa; thay đổi nằm ở migration này.

ALTER TABLE admin_users
    DROP COLUMN IF EXISTS role;

-- +goose Down
-- Khôi phục cột để đảo ngược. Mọi tài khoản cũ được gán 'admin', vì hệ thống chỉ có vai trò này.
ALTER TABLE admin_users
    ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff'));
ALTER TABLE admin_users
    ALTER COLUMN role DROP DEFAULT;
