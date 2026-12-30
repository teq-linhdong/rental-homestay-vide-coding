import { z } from "zod";

import {
  COMBO_HOURS,
  comboForHours,
  comboWindow,
  HOUR_COMBOS,
  formatOvernight,
  OVERNIGHT_START,
  type HourCombo,
} from "@/utils/combo";
import { parseIsoDate } from "@/utils/date";
import { formatDate, formatHourRange } from "@/utils/format";
import type { HourlySlot, HourlyWindow } from "@/utils/hourly";
import { ROOM_TYPES, type RoomType } from "@/utils/room-type";

export const MAX_GUESTS = 6;
export const DEFAULT_GUESTS = 2;

/**
 * Theo ngày (mặc định, không ghi lên URL), combo theo giờ (`kieu=gio`) hay combo đêm (`kieu=qua-dem`).
 */
export type StayKind = "night" | "hour" | "overnight";

/**
 * Khung giờ cho thuê theo giờ dùng khi chưa chọn phòng (ô tìm kiếm, đọc URL). Mỗi phòng có khung riêng
 * từ API; giá trị này là giả định chờ chốt, khớp với dữ liệu mock.
 */
export const DEFAULT_HOURLY_WINDOW: HourlyWindow = { openHour: 8, closeHour: 22, minHours: 2 };
export const DEFAULT_START_HOUR = 14;

/**
 * Tham số tìm phòng trên URL:
 * /phong?co-so=ho-tay&nhan=YYYY-MM-DD&tra=YYYY-MM-DD&khach=2 (theo ngày),
 * /phong?kieu=gio&ngay=YYYY-MM-DD&tu=14&so-gio=3&combo=2h&khach=2 (combo theo giờ), hoặc
 * /phong?kieu=qua-dem&ngay=YYYY-MM-DD&khach=2 (combo đêm).
 */
export type RoomSearch = {
  /** Slug cơ sở; không có nghĩa là mọi cơ sở. */
  branch?: string | undefined;
  /** `undefined` là theo ngày. */
  kind?: StayKind | undefined;
  checkIn?: string | undefined;
  checkOut?: string | undefined;
  /** Chỉ có khi `kind` là "hour" và khách đã chọn ngày. `hours` gồm cả giờ thêm. */
  hourly?: HourlySlot | undefined;
  /** Combo theo giờ khách chọn, khi `kind` là "hour". */
  combo?: HourCombo | undefined;
  /** Ngày nhận của combo đêm, khi `kind` là "overnight". */
  overnightDate?: string | undefined;
  guests?: number | undefined;
};

/** Giá trị đang nhập trong form; ô trống là "". `branch` rỗng là mọi cơ sở. */
export type RoomSearchInput = {
  branch?: string;
  kind?: StayKind;
  checkIn: string;
  checkOut: string;
  /** Combo: ngày; combo theo giờ có thêm combo, giờ bắt đầu và tổng số giờ. */
  combo?: HourCombo;
  date?: string;
  startHour?: string;
  hours?: string;
  guests: string;
};

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export type RoomSearchErrors = Partial<Record<"checkIn" | "checkOut" | "date" | "slot", string>>;

export type RoomSearchResult =
  { isValid: true; search: RoomSearch } | { isValid: false; errors: RoomSearchErrors };

/**
 * Kiểm tra form tìm phòng. Có thể bỏ trống cả hai ngày để xem mọi phòng,
 * nhưng đã chọn một ngày thì phải chọn đủ cả hai.
 */
export function validateRoomSearch(input: RoomSearchInput, today: string): RoomSearchResult {
  if (input.kind === "hour") return validateHourlySearch(input, today);
  if (input.kind === "overnight") return validateOvernightSearch(input, today);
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

function toCommonSearch(input: RoomSearchInput): Pick<RoomSearch, "branch" | "guests"> {
  const guests = z.coerce.number().int().min(1).max(MAX_GUESTS).safeParse(input.guests);
  return {
    branch: input.branch && SLUG_PATTERN.test(input.branch) ? input.branch : undefined,
    guests: guests.success ? guests.data : undefined,
  };
}

/** Lỗi của ngày thuê combo; bỏ trống ngày thì không lỗi. */
function comboDateError(date: string | undefined, today: string): string | undefined {
  if (date === undefined) return undefined;
  const parsed = parseIsoDate(date);
  if (parsed === null) return "Ngày thuê không hợp lệ";
  return parsed.isBefore(parseIsoDate(today), "day") ? "Ngày thuê đã qua" : undefined;
}

/** Combo theo giờ: có thể bỏ trống ngày để xem mọi phòng; đã chọn ngày thì giờ phải nằm trong khung của combo. */
function validateHourlySearch(input: RoomSearchInput, today: string): RoomSearchResult {
  const errors: RoomSearchErrors = {};
  const date = input.date === undefined || input.date === "" ? undefined : input.date;
  const startHour = Number(input.startHour);
  const combo = input.combo ?? "2h";
  const hours = input.hours ? Number(input.hours) : COMBO_HOURS[combo];
  const { openHour, closeHour, minHours } = comboWindow(DEFAULT_HOURLY_WINDOW, combo);

  const dateError = comboDateError(date, today);
  if (dateError) {
    errors.date = dateError;
  } else if (
    date !== undefined &&
    !(
      Number.isInteger(startHour) &&
      Number.isInteger(hours) &&
      hours >= minHours &&
      startHour >= openHour &&
      startHour + hours <= closeHour
    )
  ) {
    errors.slot = `Chọn giờ trong khung ${formatHourRange(openHour, closeHour - openHour)}, tối thiểu ${minHours} giờ`;
  }

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    search: {
      ...toCommonSearch(input),
      kind: "hour",
      combo,
      hourly: date === undefined ? undefined : { date, startHour, hours },
    },
  };
}

function validateOvernightSearch(input: RoomSearchInput, today: string): RoomSearchResult {
  const date = input.date === undefined || input.date === "" ? undefined : input.date;
  const dateError = comboDateError(date, today);
  if (dateError) return { isValid: false, errors: { date: dateError } };
  return {
    isValid: true,
    search: { ...toCommonSearch(input), kind: "overnight", overnightDate: date },
  };
}

/** Mô tả ngắn thời gian khách chọn, như "20/12 – 22/12" hay "20/12 · 14:00 – 17:00"; undefined khi chưa chọn. */
export function describeStay(search: RoomSearch): string | undefined {
  const short = (value: string) => formatDate(value).slice(0, 5);
  if (search.kind === "hour") {
    const slot = search.hourly;
    return slot && `${short(slot.date)} · ${formatHourRange(slot.startHour, slot.hours)}`;
  }
  if (search.kind === "overnight") {
    return search.overnightDate && formatOvernight(search.overnightDate);
  }
  return search.checkIn && search.checkOut
    ? `${short(search.checkIn)} – ${short(search.checkOut)}`
    : undefined;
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

/** Chặn số trang gõ tay quá lớn; trang vượt số trang thật do API đưa về trang cuối. */
const MAX_PAGE = 10_000;

/**
 * Bộ lọc của trang danh sách phòng, đọc từ URL:
 * /phong?co-so=&nhan=&tra=&khach=&gia=&loai=deluxe,premium&tien-nghi=ban-cong,bon-tam&xep=&trang=2
 */
export type RoomListSearch = RoomSearch & {
  price?: PriceRange | undefined;
  /** Loại phòng đang lọc; rỗng là mọi loại. Trên URL là `loai`. */
  roomTypes: RoomType[];
  amenities: string[];
  sort: RoomSort;
  /** Trang thứ mấy, từ 1; không có là trang đầu. Trên URL là `trang`. */
  page?: number | undefined;
};

export type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const items: unknown[] = value;
  return items[0];
}

const hourSchema = (min: number, max: number) =>
  z.preprocess(firstValue, z.coerce.number().int().min(min).max(max).optional().catch(undefined));

const urlSchema = z.object({
  kieu: z.preprocess(firstValue, z.enum(["gio", "qua-dem"]).optional().catch(undefined)),
  combo: z.preprocess(firstValue, z.enum(HOUR_COMBOS).optional().catch(undefined)),
  ngay: z.preprocess(firstValue, z.iso.date().optional().catch(undefined)),
  tu: hourSchema(0, 23),
  "so-gio": hourSchema(DEFAULT_HOURLY_WINDOW.minHours, 24),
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
  loai: z.preprocess(
    firstValue,
    z
      .string()
      .optional()
      .catch(undefined)
      // Giữ đúng thứ tự của danh sách loại, bỏ giá trị lạ và trùng.
      .transform((value) => {
        const selected = (value ?? "").split(",");
        return ROOM_TYPES.filter((type) => selected.includes(type));
      }),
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
  trang: z.preprocess(
    firstValue,
    z.coerce.number().int().min(2).max(MAX_PAGE).optional().catch(undefined),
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
  const isHourly = data.kieu === "gio";
  const isOvernight = data.kieu === "qua-dem";
  const isCombo = isHourly || isOvernight;
  const slotDate = data.ngay === undefined ? null : parseIsoDate(data.ngay);
  const { openHour, closeHour } = DEFAULT_HOURLY_WINDOW;
  const hasSlot =
    slotDate !== null &&
    data.tu !== undefined &&
    data["so-gio"] !== undefined &&
    data.tu >= openHour &&
    data.tu + data["so-gio"] <= closeHour;
  const hourly =
    isHourly && hasSlot && data.ngay !== undefined && data.tu !== undefined
      ? { date: data.ngay, startHour: data.tu, hours: data["so-gio"] ?? 0 }
      : undefined;

  return {
    branch: data["co-so"],
    kind: isHourly ? "hour" : isOvernight ? "overnight" : undefined,
    checkIn: !isCombo && hasDates ? data.nhan : undefined,
    checkOut: !isCombo && hasDates ? data.tra : undefined,
    hourly,
    combo: isHourly
      ? (data.combo ??
        comboForHours(hourly?.startHour ?? OVERNIGHT_START, hourly?.hours ?? COMBO_HOURS["2h"]))
      : undefined,
    overnightDate: isOvernight && slotDate !== null ? data.ngay : undefined,
    guests: data.khach,
    // Bộ lọc giá là giá một đêm, không dùng khi tìm theo combo.
    price: isCombo ? undefined : data.gia,
    roomTypes: data.loai,
    amenities: data["tien-nghi"],
    sort: data.xep,
    page: data.trang,
  };
}

/** Chuỗi truy vấn cho trang danh sách phòng, bỏ qua tham số không có giá trị hay đang là mặc định. */
type RoomListQueryInput = RoomSearch & {
  price?: PriceRange | undefined;
  roomTypes?: RoomType[] | undefined;
  amenities?: string[] | undefined;
  sort?: RoomSort | undefined;
  page?: number | undefined;
};

export function toRoomListQuery(search: RoomListQueryInput): string {
  const params = new URLSearchParams();
  if (search.branch) params.set("co-so", search.branch);
  if (search.kind === "hour") {
    params.set("kieu", "gio");
    if (search.hourly) {
      params.set("ngay", search.hourly.date);
      params.set("tu", String(search.hourly.startHour));
      params.set("so-gio", String(search.hourly.hours));
    }
    if (search.combo) params.set("combo", search.combo);
  } else if (search.kind === "overnight") {
    params.set("kieu", "qua-dem");
    if (search.overnightDate) params.set("ngay", search.overnightDate);
  } else {
    if (search.checkIn) params.set("nhan", search.checkIn);
    if (search.checkOut) params.set("tra", search.checkOut);
  }
  if (search.guests !== undefined) params.set("khach", String(search.guests));
  if (search.price && (search.kind ?? "night") === "night") params.set("gia", search.price);
  if (search.roomTypes && search.roomTypes.length > 0) {
    params.set("loai", search.roomTypes.join(","));
  }
  if (search.amenities && search.amenities.length > 0) {
    params.set("tien-nghi", search.amenities.join(","));
  }
  if (search.sort && search.sort !== DEFAULT_SORT) params.set("xep", search.sort);
  if (search.page !== undefined && search.page > 1) params.set("trang", String(search.page));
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
