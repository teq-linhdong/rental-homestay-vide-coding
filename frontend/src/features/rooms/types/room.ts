// Kiểu tạm cho giai đoạn 2, đặt tên theo dự kiến của API.
// Thay bằng kiểu sinh từ backend/openapi.yaml ở việc 3.0.

import type { BookedHours, HourlyWindow } from "@/utils/hourly";

export type RoomImage = { url: string; alt: string };

/** Cơ sở: một địa chỉ có nhiều phòng. */
export type Branch = {
  slug: string;
  name: string;
  /** Quận, huyện; hiện trên thẻ phòng cho gọn. */
  district: string;
  address: string;
  /** Link Google Maps, null khi chưa có. */
  mapUrl: string | null;
  /** Toạ độ để ghim lên bản đồ, null khi chưa có. */
  location: { lat: number; lng: number } | null;
};

/** Phần thông tin cơ sở đi kèm mỗi phòng. */
export type RoomBranch = Pick<Branch, "slug" | "name" | "district">;

/** Tiện nghi dùng để lọc; `slug` nằm trên URL, `label` để hiển thị. */
export type Amenity = { slug: string; label: string };

export type RoomSummary = {
  slug: string;
  /** Mã phòng hiển thị, như "P.201"; chỉ duy nhất trong một cơ sở. */
  code: string;
  branch: RoomBranch;
  name: string;
  maxGuests: number;
  /** Diện tích m², null khi chưa có số liệu. */
  areaM2: number | null;
  /** Tiện nghi nổi bật như ban công, bồn tắm. */
  amenities: Amenity[];
  /** Giá thấp nhất một đêm, số nguyên đồng. */
  nightlyPriceFrom: number;
  /** Giá thấp nhất một đơn theo giờ (số giờ tối thiểu), số nguyên đồng. */
  hourlyPriceFrom: number;
  coverImage: RoomImage | null;
};

/** Tình trạng phòng trong khoảng ngày khách chọn. API tính, frontend chỉ hiển thị. */
export type RoomStay =
  | { kind: "night"; isAvailable: true; nights: number; totalPrice: number }
  | { kind: "night"; isAvailable: false; nights: number }
  | { kind: "hour"; isAvailable: true; hours: number; totalPrice: number }
  | { kind: "hour"; isAvailable: false; hours: number };

/** Một dòng trong danh sách phòng; `stay` là null khi khách chưa chọn ngày. */
export type RoomListItem = RoomSummary & { stay: RoomStay | null };

/**
 * Một trang danh sách phòng. Backend phân trang: cắt trang, sắp xếp (phòng đã kín xếp cuối) và đếm
 * tổng đều do API làm; frontend chỉ gửi `page` và hiển thị lại. `pageSize` do API quyết định.
 */
export type RoomListPage = {
  items: RoomListItem[];
  /** Trang đang trả về, bắt đầu từ 1 (API đưa về trang cuối nếu yêu cầu vượt quá). */
  page: number;
  pageSize: number;
  /** Tổng số phòng khớp bộ lọc, mọi trang. */
  total: number;
  /** Số phòng còn trống trong ngày khách chọn, mọi trang; null khi chưa chọn ngày. */
  availableTotal: number | null;
};

/** Giá một đêm theo nhóm ngày trong tuần, số nguyên đồng. */
export type PriceTier = { label: string; price: number };

/** Khung giờ và giá thuê theo giờ của một phòng. Giá một đơn: giờ đầu + các giờ tiếp theo, không quá giá một đêm. */
export type HourlyRule = HourlyWindow & { firstHourPrice: number; nextHourPrice: number };

/** Trang chi tiết phòng. `bookedNights` là các đêm đã có khách (YYYY-MM-DD), API tính. */
export type RoomDetail = Omit<RoomSummary, "branch"> & {
  branch: Branch;
  floor: number;
  description: string;
  images: RoomImage[];
  /** Mọi tiện ích trong phòng, đủ hơn `amenities` (nhãn nổi bật dùng để lọc). */
  features: string[];
  checkInTime: string;
  checkOutTime: string;
  priceTiers: PriceTier[];
  rules: string[];
  cancellationSummary: string;
  bookedNights: string[];
  hourly: HourlyRule;
  /** Các giờ đã có khách theo ngày, gồm cả giờ bị đơn đêm chiếm; API tính. */
  bookedHours: BookedHours;
};
