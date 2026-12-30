-- Dữ liệu riêng cho E2E (việc 3.6). Chạy SAU backend/seed/dev.sql, không chạy trên production.
-- Thêm 21 phòng ở Hồ Tây để danh sách có 26 phòng đang hoạt động (4 trang, 8 phòng mỗi trang) cho test phân trang,
-- và chặn một phòng trong khoảng ngày 2099 để có phòng "Đã kín" ở trang cuối.
-- Lệnh: make e2e

BEGIN;

INSERT INTO rooms (branch_id, slug, code, name, description, max_guests, included_guests, extra_guest_fee_vnd,
                   area_m2, floor, rules, cancellation_summary, is_featured, sort_order, is_active)
SELECT b.id, 'e2e-phong-' || n, 'E.' || lpad(n::text, 3, '0'), 'Phòng E2E ' || n,
       'Phòng thêm cho test phân trang.', 2, 2, 0, 20, 1, ARRAY[]::text[],
       'Hủy trước 3 ngày được hoàn 100%.', false, 100 + n, true
FROM generate_series(1, 21) AS n
JOIN branches b ON b.slug = 'ho-tay';

INSERT INTO price_rules (room_id, kind, weekdays, night_vnd, hour_first_vnd, hour_next_vnd, priority, label)
SELECT r.id, 'base', NULL, 450000, 160000, 64000, 0, 'Thứ 2 – Thứ 5'
FROM rooms r
WHERE r.slug LIKE 'e2e-phong-%';

-- Giá combo cho phòng e2e; phòng không có giá combo chỉ đặt được theo ngày.
INSERT INTO room_combo_prices (room_id, two_hours_vnd, four_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd)
SELECT id, 390000, 510000, 760000, 810000, 80000 FROM rooms
WHERE slug LIKE 'e2e-phong-%';

-- Phòng e2e-phong-20 bị chặn cả khoảng ngày test dùng (2099-12-20 đến 2099-12-22).
INSERT INTO room_occupancies (room_id, block_reason, start_at, end_at, active)
SELECT r.id, 'e2e: phòng đã kín', '2099-12-19 00:00:00+07', '2099-12-25 00:00:00+07', true
FROM rooms r
WHERE r.slug = 'e2e-phong-20';

-- Cũng chặn e2e-phong-20 từ 9 đến 12 ngày tới (giờ Việt Nam) để test chi tiết phòng kín trong
-- khoảng 60 ngày mà API lịch trả về; test chọn 10 đến 12 ngày tới nên đụng đêm kín.
INSERT INTO room_occupancies (room_id, block_reason, start_at, end_at, active)
SELECT r.id, 'e2e: phòng kín mấy đêm tới',
       ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 9)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh',
       ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 13)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh',
       true
FROM rooms r
WHERE r.slug = 'e2e-phong-20';

COMMIT;
