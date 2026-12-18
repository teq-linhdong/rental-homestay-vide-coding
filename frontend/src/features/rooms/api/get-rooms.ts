import "server-only";

import {
  mockAmenities,
  mockBookedNightOffsets,
  mockBookedRoomSlugs,
  mockBranches,
  mockRoomDetailContent,
  mockRooms,
} from "@/features/rooms/mocks/rooms";
import type {
  Amenity,
  Branch,
  RoomDetail,
  RoomListItem,
  RoomSummary,
} from "@/features/rooms/types/room";
import type { RoomListSearch } from "@/features/rooms/utils/room-search";
import { ISO_DATE_FORMAT } from "@/lib/dayjs";
import { countNights, parseIsoDate, todayInVietnam } from "@/utils/date";

/**
 * Danh sách phòng theo bộ lọc. Giai đoạn 2 trả dữ liệu mock: chỉ lọc theo cơ sở (để tiêu đề và
 * danh sách khớp nhau khi duyệt giao diện), chưa lọc theo bộ lọc khác, chưa sắp xếp; tình trạng và
 * tổng tiền là số giả theo số đêm. Việc 3.2 đổi sang gọi API.
 */
export async function getRooms(search: RoomListSearch): Promise<RoomListItem[]> {
  const nights =
    search.checkIn && search.checkOut ? countNights(search.checkIn, search.checkOut) : null;

  return Promise.resolve(
    mockRooms
      .filter((room) => search.branch === undefined || room.branch.slug === search.branch)
      .map((room) => ({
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

const OTHER_ROOMS_LIMIT = 3;

/** Giá một đêm theo ngày trong tuần, suy từ giá thấp nhất. Quy tắc giá thật làm ở việc 3.4. */
function toPriceTiers(base: number) {
  const roundUp = (rate: number) => Math.round((base * rate) / 1000) * 1000;
  return [
    { label: "Thứ 2 – Thứ 5", price: base },
    { label: "Thứ 6, Chủ nhật", price: roundUp(1.15) },
    { label: "Thứ 7, ngày lễ", price: roundUp(1.3) },
  ];
}

/** Chi tiết một phòng; null khi không có phòng với slug này. Việc 3.2 đổi sang gọi API. */
export async function getRoom(slug: string): Promise<RoomDetail | null> {
  const room = mockRooms.find((item) => item.slug === slug);
  const branch = mockBranches.find((item) => item.slug === room?.branch.slug);
  if (!room || !branch) return Promise.resolve(null);

  const today = parseIsoDate(todayInVietnam());
  const bookedNights = mockBookedRoomSlugs.has(slug)
    ? []
    : mockBookedNightOffsets.flatMap(
        (offset) => today?.add(offset, "day").format(ISO_DATE_FORMAT) ?? [],
      );

  return Promise.resolve({
    ...room,
    ...mockRoomDetailContent,
    features: [...mockRoomDetailContent.features],
    rules: [...mockRoomDetailContent.rules],
    branch,
    images: [],
    priceTiers: toPriceTiers(room.nightlyPriceFrom),
    bookedNights,
  });
}

/** Các phòng khác để gợi ý cuối trang chi tiết. Việc 3.2 đổi sang gọi API. */
export async function getOtherRooms(slug: string): Promise<RoomSummary[]> {
  return Promise.resolve(
    mockRooms.filter((room) => room.slug !== slug).slice(0, OTHER_ROOMS_LIMIT),
  );
}
