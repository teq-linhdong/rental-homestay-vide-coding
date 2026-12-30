"use client";

import { Button } from "@/components/ui/button";
import {
  AmenityOptions,
  PriceOptions,
  RoomTypeOptions,
} from "@/features/rooms/components/room-filter-options";
import { useRoomListNavigation } from "@/features/rooms/hooks/use-room-list-navigation";
import type { Amenity } from "@/features/rooms/types/room";
import type { RoomListSearch } from "@/features/rooms/utils/room-search";

/** Máy tính: cột bộ lọc bên trái. Chọn đến đâu, URL đổi đến đó. */
export function RoomFilterSidebar({
  amenities,
  search,
}: {
  amenities: Amenity[];
  search: RoomListSearch;
}) {
  const { navigate } = useRoomListNavigation();
  // Bộ lọc giá là giá một đêm, ẩn khi tìm theo combo.
  const isDaySearch = (search.kind ?? "night") === "night";
  const hasFilter =
    search.price !== undefined || search.roomTypes.length > 0 || search.amenities.length > 0;

  return (
    <aside aria-labelledby="bo-loc" className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between rounded-xl border bg-card px-4">
        <h2 id="bo-loc" className="font-semibold">
          Bộ lọc
        </h2>
        {hasFilter && (
          <Button
            variant="link"
            size="sm"
            className="h-auto px-0"
            onClick={() => navigate({ ...search, price: undefined, roomTypes: [], amenities: [] })}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
      <section aria-labelledby="loc-loai" className="rounded-xl border bg-card p-4">
        <h3 id="loc-loai" className="mb-2 font-semibold">
          Loại phòng
        </h3>
        <RoomTypeOptions
          idPrefix="loc-loai"
          value={search.roomTypes}
          onChange={(roomTypes) => navigate({ ...search, roomTypes })}
        />
      </section>
      {isDaySearch && (
        <section aria-labelledby="loc-gia" className="rounded-xl border bg-card p-4">
          <h3 id="loc-gia" className="mb-2 font-semibold">
            Giá mỗi đêm
          </h3>
          <PriceOptions
            idPrefix="loc-gia"
            value={search.price}
            onChange={(price) => navigate({ ...search, price })}
          />
        </section>
      )}
      <section aria-labelledby="loc-tien-nghi" className="rounded-xl border bg-card p-4">
        <h3 id="loc-tien-nghi" className="mb-2 font-semibold">
          Tiện nghi
        </h3>
        <AmenityOptions
          idPrefix="loc-tien-nghi"
          amenities={amenities}
          value={search.amenities}
          onChange={(selected) => navigate({ ...search, amenities: selected })}
        />
      </section>
    </aside>
  );
}
