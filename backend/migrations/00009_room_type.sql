-- +goose Up
-- Loại phòng (docs/design.md mục 11): bốn loại cố định, phòng nào cũng có một loại.
ALTER TABLE rooms
    ADD COLUMN room_type text NOT NULL DEFAULT 'standard'
        CONSTRAINT rooms_room_type_check CHECK (room_type IN ('standard', 'deluxe', 'premium', 'family-sky-villa'));

-- +goose Down
ALTER TABLE rooms DROP COLUMN room_type;
