import "server-only";

import {
  mockAmenities,
  mockBookedHourSlots,
  mockBookedNightOffsets,
  mockFullyBookedNightOffsets,
  mockBookedRoomSlugs,
  mockBranches,
  mockRoomDetailContent,
  mockRooms,
} from "@/features/rooms/mocks/rooms";
import type {
  Amenity,
  Branch,
  RoomDetail,
  RoomListPage,
  RoomSummary,
} from "@/features/rooms/types/room";
import { mockHourlyRule } from "@/features/rooms/utils/hourly-price";
import { DEFAULT_HOURLY_WINDOW, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { apiClient } from "@/lib/api-client";
import { ISO_DATE_FORMAT } from "@/lib/dayjs";
import { parseIsoDate, todayInVietnam } from "@/utils/date";
import { slotHours } from "@/utils/hourly";

/**
 * Một trang danh sách phòng, lấy từ API. Khi khách chọn ngày hoặc giờ thì API chỉ trả phòng còn trống
 * trong khoảng đó, kèm giá. `no-store` để luôn lấy dữ liệu mới.
 */
export async function getRooms(search: RoomListSearch): Promise<RoomListPage> {
  const { data, error } = await apiClient.GET("/api/v1/rooms", {
    params: {
      query: {
        ...(search.branch !== undefined && { "co-so": search.branch }),
        ...(search.kind === "hour" && search.hourly
          ? {
              kieu: "gio" as const,
              ngay: search.hourly.date,
              tu: search.hourly.startHour,
              "so-gio": search.hourly.hours,
            }
          : search.kind !== "hour" && search.checkIn && search.checkOut
            ? { nhan: search.checkIn, tra: search.checkOut }
            : {}),
        ...(search.guests !== undefined && { khach: search.guests }),
        ...(search.price !== undefined && { gia: search.price }),
        ...(search.amenities.length > 0 && { "tien-nghi": search.amenities.join(",") }),
        xep: search.sort,
        ...(search.page !== undefined && { trang: search.page }),
      },
    },
    cache: "no-store",
  });

  if (error || !data) {
    throw new Error("Không lấy được danh sách phòng");
  }

  return data;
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
