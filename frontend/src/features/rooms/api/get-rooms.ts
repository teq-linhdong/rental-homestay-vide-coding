import "server-only";

import { mockAmenities, mockBranches, mockRooms } from "@/features/rooms/mocks/rooms";
import type {
  Amenity,
  Branch,
  RoomDetail,
  RoomListPage,
  RoomSummary,
} from "@/features/rooms/types/room";
import { DEFAULT_SORT, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { apiClient } from "@/lib/api-client";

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

/** Chi tiết một phòng từ API; null khi slug không có hoặc phòng không công khai (404). */
export async function getRoom(slug: string): Promise<RoomDetail | null> {
  const { data, response, error } = await apiClient.GET("/api/v1/rooms/{slug}", {
    params: { path: { slug } },
    cache: "no-store",
  });

  if (response.status === 404) return null;
  if (error || !data) {
    throw new Error("Không lấy được chi tiết phòng");
  }

  return data;
}

/** Phòng khác để gợi ý cuối trang chi tiết: trang đầu của danh sách, bỏ phòng đang xem. */
export async function getOtherRooms(slug: string): Promise<RoomSummary[]> {
  const page = await getRooms({ amenities: [], sort: DEFAULT_SORT });
  return page.items.filter((room) => room.slug !== slug).slice(0, OTHER_ROOMS_LIMIT);
}
