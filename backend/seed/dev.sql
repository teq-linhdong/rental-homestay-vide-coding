-- Dữ liệu mẫu cho máy phát triển và test (việc 3.2). Không chạy trên production.
-- Chạy lại được. CẢNH BÁO: TRUNCATE ... CASCADE cũng xóa đơn đặt phòng và lịch đã kín trong database dev.
-- Cũng xóa booking_submissions để giới hạn số lần gửi đơn theo IP không còn tính các lần chạy trước.
-- Lệnh: make db-seed

BEGIN;

TRUNCATE room_amenities, room_images, price_rules, rooms, amenities, branches, booking_submissions RESTART IDENTITY CASCADE;

INSERT INTO branches (slug, name, district, address, map_url, lat, lng, sort_order) VALUES
    ('ho-tay', 'Hồ Tây', 'Tây Hồ', '12 Nghi Tàm, Tây Hồ, Hà Nội', NULL, 21.0583, 105.82, 1),
    ('hoan-kiem', 'Hoàn Kiếm', 'Hoàn Kiếm', '45 Hàng Bông, Hoàn Kiếm, Hà Nội', NULL, 21.0285, 105.8522, 2),
    ('cau-giay', 'Cầu Giấy', 'Cầu Giấy', '[Số nhà, đường], Cầu Giấy, Hà Nội', NULL, 21.0333, 105.794, 3);

INSERT INTO amenities (code, name, sort_order, is_highlight) VALUES
    ('ban-cong', 'Ban công', 1, true),
    ('bon-tam', 'Bồn tắm', 2, true),
    ('bep', 'Bếp', 3, false),
    ('may-lanh', 'Máy lạnh', 4, false),
    ('wifi', 'Wifi', 5, false);

-- Phòng: ba phòng ở Hồ Tây, hai phòng ở Hoàn Kiếm; một phòng ẩn để kiểm tra không lộ ra API.
INSERT INTO rooms (branch_id, slug, code, name, description, max_guests, included_guests, extra_guest_fee_vnd,
                   area_m2, floor, rules, cancellation_summary, is_featured, sort_order, is_active)
SELECT b.id, v.slug, v.code, v.name, v.description, v.max_guests, v.included_guests, v.extra_fee,
       v.area_m2, v.floor, v.rules, v.cancellation, v.is_featured, v.sort_order, v.is_active
FROM (VALUES
    ('ho-tay', 'phong-ban-cong', 'P.201', 'Phòng Ban Công', 'Phòng nhỏ gọn, có ban công nhìn ra hồ.', 2, 2, 50000, 25, 2,
        ARRAY['Không hút thuốc trong phòng', 'Tối đa 2 khách'], 'Hủy trước 3 ngày được hoàn 100%.', true, 1, true),
    ('ho-tay', 'phong-bon-tam-ho-tay', 'P.301', 'Phòng Bồn Tắm Hồ Tây', 'Phòng rộng có bồn tắm.', 4, 2, 80000, 32, 3,
        ARRAY['Không hút thuốc trong phòng', 'Tối đa 4 khách'], 'Hủy trước 3 ngày được hoàn 100%.', true, 2, true),
    ('ho-tay', 'phong-gia-dinh', 'P.302', 'Phòng Gia Đình', 'Phòng lớn cho gia đình.', 6, 4, 100000, 45, 3,
        ARRAY['Không hút thuốc trong phòng'], 'Hủy trước 5 ngày được hoàn 100%.', false, 3, true),
    ('hoan-kiem', 'phong-bon-tam', 'P.301', 'Phòng Bồn Tắm', 'Phòng có bồn tắm và bếp nhỏ.', 4, 2, 80000, 32, 3,
        ARRAY['Không hút thuốc trong phòng', 'Tối đa 4 khách'], 'Hủy trước 3 ngày được hoàn 100%.', false, 1, true),
    ('hoan-kiem', 'phong-an', 'P.101', 'Phòng Ăn', 'Phòng ở tầng trệt, gần phố cổ.', 2, 2, 50000, 18, 1,
        ARRAY['Tối đa 2 khách'], 'Không hoàn tiền sau 24 giờ trước khi nhận phòng.', false, 2, true),
    ('hoan-kiem', 'phong-dang-an', 'P.102', 'Phòng Ẩn', 'Phòng đang ẩn, không được hiện ra API.', 2, 2, 50000, 18, 1,
        ARRAY[]::text[], 'Hủy trước 3 ngày được hoàn 100%.', true, 9, false)
) AS v(branch_slug, slug, code, name, description, max_guests, included_guests, extra_fee, area_m2, floor, rules,
       cancellation, is_featured, sort_order, is_active)
JOIN branches b ON b.slug = v.branch_slug;

-- Tiện nghi của từng phòng.
INSERT INTO room_amenities (room_id, amenity_id)
SELECT r.id, a.id
FROM (VALUES
    ('phong-ban-cong', 'ban-cong'), ('phong-ban-cong', 'bep'), ('phong-ban-cong', 'may-lanh'),
    ('phong-bon-tam-ho-tay', 'bon-tam'), ('phong-bon-tam-ho-tay', 'may-lanh'), ('phong-bon-tam-ho-tay', 'wifi'),
    ('phong-gia-dinh', 'bep'), ('phong-gia-dinh', 'wifi'),
    ('phong-bon-tam', 'bon-tam'), ('phong-bon-tam', 'bep'),
    ('phong-an', 'wifi'),
    ('phong-dang-an', 'bep')
) AS v(room_slug, amenity_code)
JOIN rooms r ON r.slug = v.room_slug
JOIN amenities a ON a.code = v.amenity_code;

-- Chưa có ảnh mẫu: kho ảnh và host ảnh chưa chốt, next/image từ chối host chưa cấu hình (xem việc 3.2).

-- Giá theo đêm và giờ. Mỗi phòng có đúng một quy tắc kind = 'base' để tính giá giờ.
INSERT INTO price_rules (room_id, kind, weekdays, night_vnd, hour_first_vnd, hour_next_vnd, priority, label)
SELECT r.id, v.kind, v.weekdays, v.night_vnd, v.hour_first, v.hour_next, v.priority, v.label
FROM (VALUES
    ('phong-ban-cong', 'base', NULL::smallint[], 450000::bigint, 160000::bigint, 64000::bigint, 0, 'Thứ 2 – Thứ 5'),
    ('phong-ban-cong', 'weekend', ARRAY[5,6,7]::smallint[], 520000, NULL::bigint, NULL::bigint, 1, 'Thứ 6, Chủ nhật'),
    ('phong-bon-tam-ho-tay', 'base', NULL::smallint[], 620000, 220000, 90000, 0, 'Thứ 2 – Thứ 5'),
    ('phong-bon-tam-ho-tay', 'weekend', ARRAY[5,6,7]::smallint[], 720000, NULL::bigint, NULL::bigint, 1, 'Thứ 6, Chủ nhật'),
    ('phong-gia-dinh', 'base', NULL::smallint[], 850000, 300000, 120000, 0, 'Thứ 2 – Thứ 5'),
    ('phong-bon-tam', 'base', NULL::smallint[], 580000, 200000, 85000, 0, 'Thứ 2 – Thứ 5'),
    ('phong-an', 'base', NULL::smallint[], 380000, 130000, 55000, 0, 'Thứ 2 – Thứ 5')
) AS v(room_slug, kind, weekdays, night_vnd, hour_first, hour_next, priority, label)
JOIN rooms r ON r.slug = v.room_slug;

-- Giá combo ban đầu cho mọi phòng mẫu (docs/design.md mục 11).
INSERT INTO room_combo_prices (room_id, two_hours_vnd, four_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd)
SELECT id, 390000, 510000, 760000, 810000, 80000 FROM rooms
ON CONFLICT (room_id) DO NOTHING;

COMMIT;
