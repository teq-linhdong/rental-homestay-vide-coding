import { z } from "zod";

import { parseIsoDate } from "@/utils/date";

export const MAX_GUESTS = 6;
export const DEFAULT_GUESTS = 2;

/** Tham số tìm phòng trên URL: /phong?co-so=ho-tay&nhan=YYYY-MM-DD&tra=YYYY-MM-DD&khach=2 */
export type RoomSearch = {
  /** Slug cơ sở; không có nghĩa là mọi cơ sở. */
  branch?: string | undefined;
  checkIn?: string | undefined;
  checkOut?: string | undefined;
  guests?: number | undefined;
};

/** Giá trị đang nhập trong form; ô trống là "". `branch` rỗng là mọi cơ sở. */
export type RoomSearchInput = {
  branch?: string;
  checkIn: string;
  checkOut: string;
  guests: string;
};

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export type RoomSearchErrors = Partial<Record<"checkIn" | "checkOut", string>>;

export type RoomSearchResult =
  { isValid: true; search: RoomSearch } | { isValid: false; errors: RoomSearchErrors };

/**
 * Kiểm tra form tìm phòng. Có thể bỏ trống cả hai ngày để xem mọi phòng,
 * nhưng đã chọn một ngày thì phải chọn đủ cả hai.
 */
export function validateRoomSearch(input: RoomSearchInput, today: string): RoomSearchResult {
  const errors: RoomSearchErrors = {};
  const checkIn = input.checkIn === "" ? undefined : input.checkIn;
  const checkOut = input.checkOut === "" ? undefined : input.checkOut;

  const checkInDate = checkIn === undefined ? undefined : parseIsoDate(checkIn);
  const checkOutDate = checkOut === undefined ? undefined : parseIsoDate(checkOut);

  if (checkInDate === null) {
    errors.checkIn = "Ngày nhận phòng không hợp lệ";
  } else if (checkInDate?.isBefore(parseIsoDate(today), "day")) {
    errors.checkIn = "Ngày nhận phòng đã qua";
  } else if (checkInDate === undefined && checkOutDate !== undefined) {
    errors.checkIn = "Chọn ngày nhận phòng";
  }

  if (checkOutDate === null) {
    errors.checkOut = "Ngày trả phòng không hợp lệ";
  } else if (checkOutDate === undefined && checkInDate !== undefined) {
    errors.checkOut = "Chọn ngày trả phòng";
  } else if (checkInDate && checkOutDate && !checkOutDate.isAfter(checkInDate, "day")) {
    errors.checkOut = "Ngày trả phòng phải sau ngày nhận phòng";
  }

  const guests = z.coerce.number().int().min(1).max(MAX_GUESTS).safeParse(input.guests);
  const branch = input.branch && SLUG_PATTERN.test(input.branch) ? input.branch : undefined;

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    search: { branch, checkIn, checkOut, guests: guests.success ? guests.data : undefined },
  };
}

export const PRICE_RANGES = [
  { value: "duoi-500", label: "Dưới 500.000đ" },
  { value: "500-800", label: "500.000đ – 800.000đ" },
  { value: "tren-800", label: "Trên 800.000đ" },
] as const;

export const SORT_OPTIONS = [
  { value: "gia-tang", label: "Giá thấp trước" },
  { value: "gia-giam", label: "Giá cao trước" },
  { value: "rong-nhat", label: "Rộng nhất trước" },
] as const;

export type PriceRange = (typeof PRICE_RANGES)[number]["value"];
export type RoomSort = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: RoomSort = "gia-tang";

/**
 * Bộ lọc của trang danh sách phòng, đọc từ URL:
 * /phong?co-so=&nhan=&tra=&khach=&gia=&tien-nghi=ban-cong,bon-tam&xep=
 */
export type RoomListSearch = RoomSearch & {
  price?: PriceRange | undefined;
  amenities: string[];
  sort: RoomSort;
};

export type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const items: unknown[] = value;
  return items[0];
}

const urlSchema = z.object({
  "co-so": z.preprocess(firstValue, z.string().regex(SLUG_PATTERN).optional().catch(undefined)),
  nhan: z.preprocess(firstValue, z.iso.date().optional().catch(undefined)),
  tra: z.preprocess(firstValue, z.iso.date().optional().catch(undefined)),
  khach: z.preprocess(
    firstValue,
    z.coerce.number().int().min(1).max(MAX_GUESTS).optional().catch(undefined),
  ),
  gia: z.preprocess(
    firstValue,
    z
      .enum(PRICE_RANGES.map((range) => range.value))
      .optional()
      .catch(undefined),
  ),
  "tien-nghi": z.preprocess(
    firstValue,
    z
      .string()
      .optional()
      .catch(undefined)
      .transform((value) => [
        ...new Set((value ?? "").split(",").filter((slug) => SLUG_PATTERN.test(slug))),
      ]),
  ),
  xep: z.preprocess(
    firstValue,
    z.enum(SORT_OPTIONS.map((option) => option.value)).catch(DEFAULT_SORT),
  ),
});

/**
 * Đọc bộ lọc từ URL. Giá trị sai bị bỏ qua thay vì báo lỗi, để link cũ hay gõ tay vẫn mở được trang.
 * Hai ngày chỉ được giữ khi đủ cả hai, đúng dạng và ngày trả sau ngày nhận.
 */
export function parseRoomListSearch(params: SearchParams): RoomListSearch {
  const data = urlSchema.parse(params);
  const checkIn = data.nhan === undefined ? null : parseIsoDate(data.nhan);
  const checkOut = data.tra === undefined ? null : parseIsoDate(data.tra);
  const hasDates = checkIn !== null && checkOut !== null && checkOut.isAfter(checkIn, "day");

  return {
    branch: data["co-so"],
    checkIn: hasDates ? data.nhan : undefined,
    checkOut: hasDates ? data.tra : undefined,
    guests: data.khach,
    price: data.gia,
    amenities: data["tien-nghi"],
    sort: data.xep,
  };
}

/** Chuỗi truy vấn cho trang danh sách phòng, bỏ qua tham số không có giá trị hay đang là mặc định. */
type RoomListQueryInput = RoomSearch & {
  price?: PriceRange | undefined;
  amenities?: string[] | undefined;
  sort?: RoomSort | undefined;
};

export function toRoomListQuery(search: RoomListQueryInput): string {
  const params = new URLSearchParams();
  if (search.branch) params.set("co-so", search.branch);
  if (search.checkIn) params.set("nhan", search.checkIn);
  if (search.checkOut) params.set("tra", search.checkOut);
  if (search.guests !== undefined) params.set("khach", String(search.guests));
  if (search.price) params.set("gia", search.price);
  if (search.amenities && search.amenities.length > 0) {
    params.set("tien-nghi", search.amenities.join(","));
  }
  if (search.sort && search.sort !== DEFAULT_SORT) params.set("xep", search.sort);
  // Giữ dấu phẩy dễ đọc trên URL.
  return params.toString().replaceAll("%2C", ",");
}

/** Cơ sở đang chọn trong danh sách đã có; slug không còn tồn tại thì coi như mọi cơ sở. */
export function findBranch<T extends { slug: string }>(branches: T[], slug: string | undefined) {
  return slug === undefined ? undefined : branches.find((branch) => branch.slug === slug);
}

/** Bỏ cơ sở khỏi bộ lọc khi slug không còn trong danh sách, để trang hiện mọi cơ sở thay vì danh sách trống. */
export function withKnownBranch(
  search: RoomListSearch,
  branches: { slug: string }[],
): RoomListSearch {
  return { ...search, branch: findBranch(branches, search.branch)?.slug };
}
