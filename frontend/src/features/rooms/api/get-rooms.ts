import "server-only";

import {
  mockAmenities,
  mockBookedRoomSlugs,
  mockBranches,
  mockRooms,
} from "@/features/rooms/mocks/rooms";
import type { Amenity, Branch, RoomListItem } from "@/features/rooms/types/room";
import type { RoomListSearch } from "@/features/rooms/utils/room-search";
import { countNights } from "@/utils/date";

/**
 * Danh sách phòng theo bộ lọc. Giai đoạn 2 trả dữ liệu mock: chưa lọc, chưa sắp xếp,
 * chỉ điền tình trạng và tổng tiền giả theo số đêm để dựng giao diện. Việc 3.2 đổi sang gọi API.
 */
export async function getRooms(search: RoomListSearch): Promise<RoomListItem[]> {
  const nights =
    search.checkIn && search.checkOut ? countNights(search.checkIn, search.checkOut) : null;

  return Promise.resolve(
    mockRooms.map((room) => ({
      ...room,
      stay:
        nights === null
          ? null
          : mockBookedRoomSlugs.has(room.slug)
            ? { isAvailable: false, nights }
            : { isAvailable: true, nights, totalPrice: room.nightlyPriceFrom * nights },
    })),
  );
}

/** Tiện nghi để lọc nhanh. Việc 3.2 đổi sang gọi API. */
export async function getAmenities(): Promise<Amenity[]> {
  return Promise.resolve([...mockAmenities]);
}

/** Các cơ sở, theo thứ tự hiển thị. Việc 3.2 đổi sang gọi API. */
export async function getBranches(): Promise<Branch[]> {
  return Promise.resolve([...mockBranches]);
}
