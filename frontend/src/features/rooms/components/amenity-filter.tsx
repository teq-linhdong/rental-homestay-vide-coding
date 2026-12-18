"use client";

import { useRoomListNavigation } from "@/features/rooms/hooks/use-room-list-navigation";
import type { Amenity } from "@/features/rooms/types/room";
import type { RoomListSearch } from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";

const chipClassName =
  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** Lọc nhanh theo tiện nghi. Chọn được nhiều nhãn; "Tất cả" bỏ hết. */
export function AmenityFilter({
  amenities,
  search,
}: {
  amenities: Amenity[];
  search: RoomListSearch;
}) {
  const { navigate } = useRoomListNavigation();
  const selected = new Set(search.amenities);

  function handleToggle(slug: string) {
    const next = selected.has(slug)
      ? search.amenities.filter((item) => item !== slug)
      : [...search.amenities, slug];
    navigate({ ...search, amenities: next });
  }

  return (
    <div
      role="group"
      aria-label="Lọc theo tiện nghi"
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
    >
      <button
        type="button"
        aria-pressed={selected.size === 0}
        onClick={() => navigate({ ...search, amenities: [] })}
        className={cn(
          chipClassName,
          selected.size === 0
            ? "border-primary bg-primary text-primary-foreground"
            : "bg-card hover:bg-secondary",
        )}
      >
        Tất cả
      </button>
      {amenities.map((amenity) => {
        const isSelected = selected.has(amenity.slug);
        return (
          <button
            key={amenity.slug}
            type="button"
            aria-pressed={isSelected}
            onClick={() => handleToggle(amenity.slug)}
            className={cn(
              chipClassName,
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-secondary",
            )}
          >
            {amenity.label}
          </button>
        );
      })}
    </div>
  );
}
