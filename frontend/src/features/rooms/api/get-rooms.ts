import "server-only";

import type {
  Amenity,
  Branch,
  RoomDetail,
  RoomListPage,
  RoomSummary,
} from "@/features/rooms/types/room";
import { DEFAULT_SORT, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { apiClient } from "@/lib/api-client";

/** Tham số thời gian của danh sách phòng; tìm combo thì luôn gửi `kieu` để API lọc phòng bán combo. */
function toStayQuery(search: RoomListSearch) {
  if (search.kind === "hour") {
    const slot = search.hourly;
    return slot
      ? { kieu: "gio" as const, ngay: slot.date, tu: slot.startHour, "so-gio": slot.hours }
      : { kieu: "gio" as const };
  }
  if (search.kind === "overnight") {
    const date = search.overnightDate;
    return { kieu: "qua-dem" as const, ...(date !== undefined && { ngay: date }) };
  }
  return search.checkIn && search.checkOut ? { nhan: search.checkIn, tra: search.checkOut } : {};
}

/**
 * Một trang danh sách phòng, lấy từ API. Khi khách chọn ngày hoặc giờ thì API chỉ trả phòng còn trống
 * trong khoảng đó, kèm giá. `no-store` để luôn lấy dữ liệu mới.
 */
export async function getRooms(search: RoomListSearch): Promise<RoomListPage> {
  const { data, error } = await apiClient.GET("/api/v1/rooms", {
    params: {
      query: {
        ...(search.branch !== undefined && { "co-so": search.branch }),
        ...toStayQuery(search),
        ...(search.guests !== undefined && { khach: search.guests }),
        ...(search.price !== undefined && !search.kind && { gia: search.price }),
        ...(search.roomTypes.length > 0 && { loai: search.roomTypes.join(",") }),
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

/** Slug mọi phòng đang hoạt động, cho sitemap. Đi qua từng trang của danh sách phòng. */
export async function getAllRoomSlugs(): Promise<string[]> {
  const slugs: string[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await apiClient.GET("/api/v1/rooms", {
      params: { query: { trang: page } },
      cache: "no-store",
    });
    if (error || !data) {
      throw new Error("Không lấy được danh sách phòng");
    }
    slugs.push(...data.items.map((room) => room.slug));
    // Trang rỗng hoặc đã tới trang cuối thì dừng; pageSize 0 không được lặp mãi.
    if (data.items.length === 0 || page * data.pageSize >= data.total) return slugs;
  }
}

/** Tiện nghi để lọc nhanh, lấy từ API. */
export async function getAmenities(): Promise<Amenity[]> {
  const { data, error } = await apiClient.GET("/api/v1/amenities");
  if (error || !data) {
    throw new Error("Không lấy được danh sách tiện nghi");
  }
  return data;
}

/** Các cơ sở, theo thứ tự hiển thị, lấy từ API. */
export async function getBranches(): Promise<Branch[]> {
  const { data, error } = await apiClient.GET("/api/v1/branches");
  if (error || !data) {
    throw new Error("Không lấy được danh sách cơ sở");
  }
  return data;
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
  const page = await getRooms({ roomTypes: [], amenities: [], sort: DEFAULT_SORT });
  return page.items.filter((room) => room.slug !== slug).slice(0, OTHER_ROOMS_LIMIT);
}
