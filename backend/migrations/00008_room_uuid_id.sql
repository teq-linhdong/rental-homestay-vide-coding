-- +goose Up
-- ID phòng chuyển từ bigint sang UUIDv7 (docs/design.md mục 10, việc 3.14). Giữ nguyên dữ liệu;
-- ID mới được cấp theo thứ tự ID cũ, nên ORDER BY id vẫn ra đúng thứ tự tạo phòng.

CREATE TEMPORARY TABLE room_id_map (old_id bigint PRIMARY KEY, new_id uuid NOT NULL);

-- +goose StatementBegin
DO $$
DECLARE
    room record;
BEGIN
    FOR room IN SELECT id FROM rooms ORDER BY id LOOP
        INSERT INTO room_id_map VALUES (room.id, uuidv7());
    END LOOP;
END $$;
-- +goose StatementEnd

-- ALTER ... USING không cho subquery, nên tra bảng qua hàm tạm.
CREATE FUNCTION pg_temp.new_room_id(bigint) RETURNS uuid LANGUAGE sql STABLE
    AS 'SELECT new_id FROM room_id_map WHERE old_id = $1';

ALTER TABLE room_images DROP CONSTRAINT room_images_room_id_fkey;
ALTER TABLE room_amenities DROP CONSTRAINT room_amenities_room_id_fkey;
ALTER TABLE price_rules DROP CONSTRAINT price_rules_room_id_fkey;
ALTER TABLE room_combo_prices DROP CONSTRAINT room_combo_prices_room_id_fkey;
ALTER TABLE bookings DROP CONSTRAINT bookings_room_id_fkey;
ALTER TABLE room_occupancies DROP CONSTRAINT room_occupancies_room_id_fkey;

ALTER TABLE rooms ALTER COLUMN id DROP IDENTITY;
ALTER TABLE rooms ALTER COLUMN id TYPE uuid USING pg_temp.new_room_id(id);
ALTER TABLE rooms ALTER COLUMN id SET DEFAULT uuidv7();

-- Index, khóa chính và ràng buộc chống trùng lịch trên các cột này được Postgres dựng lại.
ALTER TABLE room_images ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);
ALTER TABLE room_amenities ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);
ALTER TABLE price_rules ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);
ALTER TABLE room_combo_prices ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);
ALTER TABLE bookings ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);
ALTER TABLE room_occupancies ALTER COLUMN room_id TYPE uuid USING pg_temp.new_room_id(room_id);

ALTER TABLE room_images ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_amenities ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE price_rules ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_combo_prices ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE bookings ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_occupancies ADD FOREIGN KEY (room_id) REFERENCES rooms (id);

DROP FUNCTION pg_temp.new_room_id(bigint);
DROP TABLE room_id_map;

-- +goose Down
-- Số cũ không lưu lại: phòng được đánh số mới từ 1 theo thứ tự tạo.
CREATE TEMPORARY TABLE room_id_map (old_id uuid PRIMARY KEY, new_id bigint NOT NULL);
INSERT INTO room_id_map SELECT id, row_number() OVER (ORDER BY id) FROM rooms;

CREATE FUNCTION pg_temp.old_room_id(uuid) RETURNS bigint LANGUAGE sql STABLE
    AS 'SELECT new_id FROM room_id_map WHERE old_id = $1';

ALTER TABLE room_images DROP CONSTRAINT room_images_room_id_fkey;
ALTER TABLE room_amenities DROP CONSTRAINT room_amenities_room_id_fkey;
ALTER TABLE price_rules DROP CONSTRAINT price_rules_room_id_fkey;
ALTER TABLE room_combo_prices DROP CONSTRAINT room_combo_prices_room_id_fkey;
ALTER TABLE bookings DROP CONSTRAINT bookings_room_id_fkey;
ALTER TABLE room_occupancies DROP CONSTRAINT room_occupancies_room_id_fkey;

ALTER TABLE rooms ALTER COLUMN id DROP DEFAULT;
ALTER TABLE rooms ALTER COLUMN id TYPE bigint USING pg_temp.old_room_id(id);
ALTER TABLE rooms ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY;
SELECT setval(pg_get_serial_sequence('rooms', 'id'), COALESCE(max(id), 0) + 1, false) FROM rooms;

ALTER TABLE room_images ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);
ALTER TABLE room_amenities ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);
ALTER TABLE price_rules ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);
ALTER TABLE room_combo_prices ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);
ALTER TABLE bookings ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);
ALTER TABLE room_occupancies ALTER COLUMN room_id TYPE bigint USING pg_temp.old_room_id(room_id);

ALTER TABLE room_images ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_amenities ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE price_rules ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_combo_prices ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE bookings ADD FOREIGN KEY (room_id) REFERENCES rooms (id);
ALTER TABLE room_occupancies ADD FOREIGN KEY (room_id) REFERENCES rooms (id);

DROP FUNCTION pg_temp.old_room_id(uuid);
DROP TABLE room_id_map;
