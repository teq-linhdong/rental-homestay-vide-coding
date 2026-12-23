-- +goose Up
-- Bổ sung trường hiển thị công khai của phòng và cơ sở (việc 3.2).
-- Bảng 00002 đã merge nên không sửa; các cột thêm ở đây đều có giá trị mặc định.

ALTER TABLE branches
    ADD COLUMN district   text NOT NULL DEFAULT '',
    ADD COLUMN lat        double precision,
    ADD COLUMN lng        double precision,
    ADD COLUMN sort_order integer NOT NULL DEFAULT 0,
    ADD CONSTRAINT branches_location_pair CHECK ((lat IS NULL) = (lng IS NULL));

ALTER TABLE amenities
    ADD COLUMN sort_order   integer NOT NULL DEFAULT 0,
    ADD COLUMN is_highlight boolean NOT NULL DEFAULT false;

ALTER TABLE rooms
    ADD COLUMN area_m2              integer CHECK (area_m2 IS NULL OR area_m2 > 0),
    ADD COLUMN floor                integer NOT NULL DEFAULT 1,
    ADD COLUMN rules                text[]  NOT NULL DEFAULT '{}',
    ADD COLUMN cancellation_summary text    NOT NULL DEFAULT '',
    ADD COLUMN is_featured          boolean NOT NULL DEFAULT false,
    ADD COLUMN sort_order           integer NOT NULL DEFAULT 0;

ALTER TABLE price_rules
    ADD COLUMN label text NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE price_rules
    DROP COLUMN IF EXISTS label;

ALTER TABLE rooms
    DROP COLUMN IF EXISTS sort_order,
    DROP COLUMN IF EXISTS is_featured,
    DROP COLUMN IF EXISTS cancellation_summary,
    DROP COLUMN IF EXISTS rules,
    DROP COLUMN IF EXISTS floor,
    DROP COLUMN IF EXISTS area_m2;

ALTER TABLE amenities
    DROP COLUMN IF EXISTS is_highlight,
    DROP COLUMN IF EXISTS sort_order;

ALTER TABLE branches
    DROP CONSTRAINT IF EXISTS branches_location_pair,
    DROP COLUMN IF EXISTS sort_order,
    DROP COLUMN IF EXISTS lng,
    DROP COLUMN IF EXISTS lat,
    DROP COLUMN IF EXISTS district;
