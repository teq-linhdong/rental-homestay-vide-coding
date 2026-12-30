-- Dữ liệu phòng thật của Kove Home 1 và Kove Home 2. Lệnh: make db-seed-kove
-- Chỉ thêm, chạy lại được: dòng đã có được giữ nguyên, nên giá và nội dung admin đã sửa không bị ghi đè.
-- Ngoại lệ: các cơ sở mẫu của dev.sql (nếu có) bị ẩn, không bị xóa. Không chạy dev.sql hay e2e.sql kèm theo
-- trên database thật.
--
-- Chưa có: Kove Living (bán combo 3h, 6h mà web chưa hỗ trợ), ảnh, giảm giá, điểm đánh giá, loại phòng.

BEGIN;

UPDATE branches SET is_active = false, updated_at = now()
WHERE slug IN ('ho-tay', 'hoan-kiem', 'cau-giay') AND is_active;

-- Nguồn chỉ có tên khu vực, dùng tạm cho cả quận và địa chỉ; sửa ở trang admin khi có địa chỉ đầy đủ.
INSERT INTO branches (slug, name, district, address, sort_order) VALUES
    ('kove-home-1', 'Kove Home 1', 'Đoàn Thị Điểm', 'Đoàn Thị Điểm', 1),
    ('kove-home-2', 'Kove Home 2', 'Tân Cảng', 'Tân Cảng', 2)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO amenities (code, name, sort_order, is_highlight) VALUES
    ('ban-cong', 'Ban công', 1, true),
    ('bon-tam', 'Bồn tắm', 2, true),
    ('bep', 'Bếp', 3, true),
    ('giuong-king', 'Giường Size King', 6, false),
    ('sofa', 'Sofa', 7, false),
    ('may-chieu', 'Máy chiếu', 8, false),
    ('netflix-youtube', 'Netflix & YouTube', 9, false),
    ('nha-ve-sinh-rieng', 'Nhà vệ sinh riêng', 10, false),
    ('ban-trang-diem', 'Bàn tiện ích/trang điểm', 11, false),
    ('cua-so', 'Cửa sổ', 12, false),
    ('san-sau', 'Sân sau', 13, false),
    ('board-game', 'Board Game', 14, false)
ON CONFLICT (code) DO NOTHING;

-- Phòng 2 khách; phòng loại PREMIUM được đưa lên trang chủ; tầng suy từ số phòng.
CREATE TEMPORARY TABLE kove_rooms (
    branch_slug  text,
    slug         text,
    code         text,
    name         text,
    floor        integer,
    is_featured  boolean,
    sort_order   integer,
    description  text,
    amenities    text[],
    two_hours    bigint,
    four_hours   bigint,
    seven_hours  bigint,
    overnight    bigint,
    full_day     bigint,
    extra_hour   bigint
) ON COMMIT DROP;

INSERT INTO kove_rooms VALUES
    ('kove-home-1', 'vinh-dap', 'G01', 'Vịnh Dập', 1, false, 1,
     'Không gian lãng mạn, nơi ánh đèn ấm và sự riêng tư giúp mỗi phút bên nhau thêm sâu đậm.',
     ARRAY['giuong-king', 'sofa', 'may-chieu', 'nha-ve-sinh-rieng', 'bep', 'san-sau', 'board-game'],
     390000, 510000, 760000, 810000, 1100000, 80000),
    ('kove-home-1', 'vinh-diu', '102', 'Vịnh Dìu', 1, false, 2,
     'Góc nghỉ chân êm đềm cho đôi lứa, nơi tiếng nhạc khẽ và ánh đèn dịu tạo nên một đêm hẹn hò đầy yêu thương.',
     ARRAY['giuong-king', 'sofa', 'may-chieu', 'nha-ve-sinh-rieng', 'bep', 'board-game'],
     360000, 490000, 710000, 740000, 1050000, 70000),
    ('kove-home-1', 'vinh-man', '201', 'Vịnh Mân', 2, false, 3,
     'Không gian riêng tư cho cặp đôi, nơi mỗi cái chạm đều trở thành khoảnh khắc ngọt ngào',
     ARRAY['giuong-king', 'sofa', 'bon-tam', 'may-chieu', 'ban-cong', 'nha-ve-sinh-rieng', 'bep', 'board-game'],
     390000, 510000, 760000, 810000, 1100000, 80000),
    ('kove-home-1', 'vinh-me', '202', 'Vịnh Mê', 2, false, 4,
     'Không gian riêng tư cho cặp đôi, nơi mỗi cái chạm đều trở thành khoảnh khắc ngọt ngào',
     ARRAY['giuong-king', 'sofa', 'bon-tam', 'ban-trang-diem', 'may-chieu', 'ban-cong', 'nha-ve-sinh-rieng', 'bep', 'board-game'],
     390000, 510000, 760000, 810000, 1100000, 80000),
    ('kove-home-1', 'vinh-som', '301', 'Vịnh Sôm', 3, true, 5,
     'Một chốn hẹn hò yên ả, nơi bình minh dịu nhẹ và không gian riêng tư giúp hai bạn viết tiếp câu chuyện yêu thương theo cách của riêng mình.',
     ARRAY['giuong-king', 'sofa', 'bon-tam', 'ban-trang-diem', 'may-chieu', 'ban-cong', 'nha-ve-sinh-rieng', 'bep', 'board-game'],
     420000, 540000, 820000, 870000, 1240000, 90000),
    ('kove-home-1', 'vinh-chuy', '302', 'Vịnh Chuy', 3, true, 6,
     'Không gian lãng mạn cho trái tim đang yêu, nơi mỗi góc nhỏ đều lưu giữ những khoảnh khắc ngọt ngào nhất.',
     ARRAY['giuong-king', 'sofa', 'bon-tam', 'ban-trang-diem', 'may-chieu', 'nha-ve-sinh-rieng', 'ban-cong', 'bep', 'board-game'],
     420000, 540000, 820000, 870000, 1240000, 90000),
    ('kove-home-1', 'vinh-mo', '402', 'Vịnh Mơ', 4, false, 7,
     'Khoảng trời riêng nồng nàn như cánh hồng đêm, nơi hai bạn có thể thì thầm, cười khẽ và ôm trọn nhau trong cảm giác bình yên.',
     ARRAY['giuong-king', 'sofa', 'ban-trang-diem', 'may-chieu', 'nha-ve-sinh-rieng', 'ban-cong', 'bep', 'board-game'],
     360000, 490000, 710000, 740000, 1050000, 70000),

    ('kove-home-2', 'vinh-mai', '101', 'Vịnh Mai', 1, false, 1,
     'Điểm hẹn ấm áp tại Tân Cảng, dành cho những câu chuyện nhỏ và khoảnh khắc gần gũi.',
     ARRAY['giuong-king', 'sofa', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     340000, 480000, 720000, 730000, 1150000, 80000),
    ('kove-home-2', 'vinh-ha', '102', 'Vịnh Hạ', 1, false, 2,
     'Một góc nghỉ ngơi nhẹ nhàng tại Tân Cảng, dành cho những phút giây thư giãn bên nhau.',
     ARRAY['giuong-king', 'sofa', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     340000, 480000, 720000, 730000, 1150000, 80000),
    ('kove-home-2', 'vinh-moc', '103', 'Vịnh Mộc', 1, true, 3,
     'Góc hẹn gần gũi tại Tân Cảng, dành cho những phút giây bình yên và những câu chuyện chân thành.',
     ARRAY['giuong-king', 'bon-tam', 'bep', 'sofa', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     450000, 610000, 860000, 900000, 1400000, 80000),
    ('kove-home-2', 'vinh-mam', '104', 'Vịnh Mầm', 1, false, 4,
     'Một chốn dừng chân dịu êm tại Tân Cảng, nơi những cảm xúc yêu thương được nâng niu.',
     ARRAY['giuong-king', 'sofa', 'bep', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     390000, 530000, 760000, 780000, 1124000, 80000),
    ('kove-home-2', 'vinh-hien', '201', 'Vịnh Hiên', 2, false, 5,
     'Chốn hẹn yên bình tại Tân Cảng, nơi hai bạn có thể chậm lại và tận hưởng thời gian bên nhau.',
     ARRAY['giuong-king', 'sofa', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     340000, 480000, 720000, 730000, 1150000, 80000),
    ('kove-home-2', 'vinh-to', '202', 'Vịnh Tơ', 2, false, 6,
     'Một điểm hẹn ngọt ngào tại Tân Cảng, để những phút giây bên nhau thêm gắn kết và đáng nhớ.',
     ARRAY['giuong-king', 'sofa', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'board-game'],
     340000, 480000, 720000, 730000, 1150000, 80000),
    ('kove-home-2', 'vinh-nhien', '203', 'Vịnh Nhiên', 2, true, 7,
     'Khoảng nghỉ thư thái tại Tân Cảng, nơi hai bạn có thể tận hưởng những khoảnh khắc giản dị bên nhau.',
     ARRAY['giuong-king', 'sofa', 'bon-tam', 'cua-so', 'ban-trang-diem', 'netflix-youtube', 'bep', 'board-game'],
     450000, 610000, 860000, 900000, 1400000, 80000),
    ('kove-home-2', 'vinh-lam', '204', 'Vịnh Lam', 2, false, 8,
     'Một khoảng lặng dịu dàng tại Tân Cảng, để mỗi cuộc hẹn trở thành kỷ niệm đáng nhớ.',
     ARRAY['giuong-king', 'sofa', 'ban-trang-diem', 'netflix-youtube', 'bep', 'board-game'],
     390000, 530000, 760000, 780000, 1124000, 80000),
    ('kove-home-2', 'vinh-may', '303', 'Vịnh Mây', 3, true, 9,
     'Chốn nghỉ ngơi êm đềm tại Tân Cảng, để hai bạn tạm gác nhịp sống bận rộn và ở bên nhau.',
     ARRAY['giuong-king', 'bon-tam', 'bep', 'cua-so', 'netflix-youtube', 'board-game', 'ban-trang-diem', 'sofa'],
     450000, 610000, 860000, 900000, 1400000, 80000);

INSERT INTO rooms (branch_id, slug, code, name, description, max_guests, included_guests, floor,
                   cancellation_summary, is_featured, sort_order)
SELECT b.id, k.slug, k.code, k.name, k.description, 2, 2, k.floor,
       'Theo chính sách hủy phòng.', k.is_featured, k.sort_order
FROM kove_rooms k
JOIN branches b ON b.slug = k.branch_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO room_amenities (room_id, amenity_id)
SELECT r.id, a.id
FROM kove_rooms k
JOIN rooms r ON r.slug = k.slug
CROSS JOIN unnest(k.amenities) AS want(code)
JOIN amenities a ON a.code = want.code
ON CONFLICT DO NOTHING;

-- Giá một ngày là "Combo ngày (14h-12h)" của nguồn.
INSERT INTO price_rules (room_id, kind, night_vnd, priority, label)
SELECT r.id, 'base', k.full_day, 0, 'Mọi ngày'
FROM kove_rooms k
JOIN rooms r ON r.slug = k.slug
WHERE NOT EXISTS (SELECT 1 FROM price_rules p WHERE p.room_id = r.id AND p.kind = 'base');

INSERT INTO room_combo_prices (room_id, two_hours_vnd, four_hours_vnd, seven_hours_vnd, overnight_vnd, extra_hour_vnd)
SELECT r.id, k.two_hours, k.four_hours, k.seven_hours, k.overnight, k.extra_hour
FROM kove_rooms k
JOIN rooms r ON r.slug = k.slug
ON CONFLICT (room_id) DO NOTHING;

COMMIT;
