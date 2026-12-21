import "server-only";

import {
  mockAmenities,
  mockBookedHourSlots,
  mockBookedNightOffsets,
  mockFullyBookedNightOffsets,
  mockBookedRoomSlugs,
  MOCK_ROOMS_PAGE_SIZE,
  mockBranches,
  mockRoomDetailContent,
  mockRooms,
} from "@/features/rooms/mocks/rooms";
import type {
  Amenity,
  Branch,
  RoomDetail,
  RoomListItem,
  RoomListPage,
  RoomSummary,
} from "@/features/rooms/types/room";
import { estimateHourlyTotal, mockHourlyRule } from "@/features/rooms/utils/hourly-price";
import { DEFAULT_HOURLY_WINDOW, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { ISO_DATE_FORMAT } from "@/lib/dayjs";
import { countNights, parseIsoDate, todayInVietnam } from "@/utils/date";
import { slotHours } from "@/utils/hourly";

/**
 * Một trang danh sách phòng theo bộ lọc. Giai đoạn 2 trả dữ liệu mock: chỉ lọc theo cơ sở (để tiêu
 * đề và danh sách khớp nhau khi duyệt giao diện), chưa lọc theo bộ lọc khác, chưa sắp xếp theo giá;
 * tình trạng và tổng tiền là số giả theo số đêm hoặc số giờ. Phân trang giả lập đúng như API sẽ làm:
 * phòng đã kín xếp cuối, rồi cắt trang. Việc 3.2 đổi sang gọi API (`page` gửi lên, `pageSize` trả về).
 */
export async function getRooms(search: RoomListSearch): Promise<RoomListPage> {
  const nights =
    search.kind !== "hour" && search.checkIn && search.checkOut
      ? countNights(search.checkIn, search.checkOut)
      : null;
  const slot = search.kind === "hour" ? search.hourly : undefined;

  function toStay(room: RoomSummary): RoomListItem["stay"] {
    const isBooked = mockBookedRoomSlugs.has(room.slug);
    if (slot) {
      const { hours } = slot;
      if (isBooked) return { kind: "hour", isAvailable: false, hours };
      const rule = mockHourlyRule(room.hourlyPriceFrom, DEFAULT_HOURLY_WINDOW.minHours);
      const totalPrice = estimateHourlyTotal(rule, hours, room.nightlyPriceFrom);
      return { kind: "hour", isAvailable: true, hours, totalPrice };
    }
    if (nights === null) return null;
    if (isBooked) return { kind: "night", isAvailable: false, nights };
    return { kind: "night", isAvailable: true, nights, totalPrice: room.nightlyPriceFrom * nights };
  }

  const matched: RoomListItem[] = mockRooms
    .filter((room) => search.branch === undefined || room.branch.slug === search.branch)
    .map((room) => ({ ...room, stay: toStay(room) }));
  // Phòng còn trống trước, phòng đã kín sau; sort ổn định nên thứ tự còn lại giữ nguyên.
  const sorted = matched.toSorted(
    (a, b) => Number(a.stay?.isAvailable === false) - Number(b.stay?.isAvailable === false),
  );

  const pageSize = MOCK_ROOMS_PAGE_SIZE;
  const lastPage = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(search.page ?? 1, 1), lastPage);
  const hasStay = matched.some((room) => room.stay !== null);

  return Promise.resolve({
    items: sorted.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: sorted.length,
    availableTotal: hasStay
      ? matched.filter((room) => room.stay?.isAvailable === true).length
      : null,
  });
}

/** Slug mọi phòng, cho sitemap. Việc 3.2 đổi sang gọi API (đi qua từng trang hoặc endpoint riêng). */
export async function getAllRoomSlugs(): Promise<string[]> {
  return Promise.resolve(mockRooms.map((room) => room.slug));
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
  // Phòng giả lập "đã kín" thì kín mọi đêm sắp tới, để chặn đặt phòng dù khách chọn ngày nào.
  const isFullyBooked = mockBookedRoomSlugs.has(slug);
  const bookedNights = (
    isFullyBooked ? mockFullyBookedNightOffsets : mockBookedNightOffsets
  ).flatMap((offset) => today?.add(offset, "day").format(ISO_DATE_FORMAT) ?? []);

  const bookedHours: Record<string, number[]> = {};
  const addHours = (day: string, hours: number[]) => {
    bookedHours[day] = [...(bookedHours[day] ?? []), ...hours];
  };
  if (isFullyBooked) {
    for (const night of bookedNights) addHours(night, slotHours(0, 24));
  } else {
    const checkInHour = Number.parseInt(mockRoomDetailContent.checkInTime, 10);
    const checkOutHour = Number.parseInt(mockRoomDetailContent.checkOutTime, 10);
    for (const night of bookedNights) {
      // Đêm D: ở từ giờ nhận phòng ngày D tới giờ trả phòng ngày D+1.
      const next = parseIsoDate(night)?.add(1, "day").format(ISO_DATE_FORMAT);
      addHours(night, slotHours(checkInHour, 24 - checkInHour));
      if (next) addHours(next, slotHours(0, checkOutHour));
    }
    for (const { dayOffset, startHour, hours } of mockBookedHourSlots) {
      const day = today?.add(dayOffset, "day").format(ISO_DATE_FORMAT);
      if (day) addHours(day, slotHours(startHour, hours));
    }
  }

  return Promise.resolve({
    ...room,
    ...mockRoomDetailContent,
    hourly: mockHourlyRule(room.hourlyPriceFrom, DEFAULT_HOURLY_WINDOW.minHours),
    bookedHours,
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
