import { z } from "zod";

import { paths } from "@/config/paths";
import {
  DEFAULT_HOURLY_WINDOW,
  MAX_GUESTS,
  type SearchParams,
  type StayKind,
} from "@/features/rooms/utils/room-search";
import { isRangeFree } from "@/utils/availability";
import { HOUR_COMBOS, isOvernightAllowed, type HourCombo } from "@/utils/combo";
import { countNights, parseIsoDate } from "@/utils/date";
import type { DateRange } from "@/utils/date-range";
import {
  isSlotAllowed,
  type BookedHours,
  type HourlySlot,
  type HourlyWindow,
} from "@/utils/hourly";

/** Thời gian khách chọn ở trang phòng; ngày hoặc giờ chưa chọn thì thiếu. */
export type StaySelection =
  | { kind: "night"; range: DateRange }
  | { kind: "hour"; slot: HourlySlot | undefined; combo?: HourCombo | undefined }
  | { kind: "overnight"; date: string | undefined };

/**
 * Đường dẫn sang form đặt phòng: /dat-phong?phong=&nhan=&tra=&khach=, ...&kieu=gio&ngay=&tu=&so-gio=&combo=
 * hoặc ...&kieu=qua-dem&ngay=
 */
export function toBookingHref(roomSlug: string, stay: StaySelection, guests: number): string {
  const params = new URLSearchParams({ phong: roomSlug });
  if (stay.kind === "hour") {
    params.set("kieu", "gio");
    if (stay.slot) {
      params.set("ngay", stay.slot.date);
      params.set("tu", String(stay.slot.startHour));
      params.set("so-gio", String(stay.slot.hours));
    }
    if (stay.combo) params.set("combo", stay.combo);
  } else if (stay.kind === "overnight") {
    params.set("kieu", "qua-dem");
    if (stay.date) params.set("ngay", stay.date);
  } else {
    if (stay.range.from) params.set("nhan", stay.range.from);
    if (stay.range.to) params.set("tra", stay.range.to);
  }
  params.set("khach", String(guests));
  return `${paths.booking}?${params.toString()}`;
}

const baseSchema = z.object({
  phong: z.string().regex(/^[a-z0-9-]+$/),
  khach: z.coerce.number().int().min(1).max(MAX_GUESTS),
});
const nightSchema = baseSchema.extend({ nhan: z.iso.date(), tra: z.iso.date() });
const hourSchema = baseSchema.extend({
  kieu: z.literal("gio"),
  ngay: z.iso.date(),
  tu: z.coerce.number().int().min(0).max(23),
  "so-gio": z.coerce.number().int().min(DEFAULT_HOURLY_WINDOW.minHours).max(24),
  combo: z.enum(HOUR_COMBOS).optional().catch(undefined),
});
const overnightSchema = baseSchema.extend({ kieu: z.literal("qua-dem"), ngay: z.iso.date() });

export type BookingQueryStay =
  | { kind: "night"; checkIn: string; checkOut: string }
  | ({ kind: "hour" } & HourlySlot)
  | { kind: "overnight"; date: string };

export type BookingQuery = {
  roomSlug: string;
  guests: number;
  stay: BookingQueryStay;
  /** Combo theo giờ khách chọn; không nằm trong đơn gửi đi vì API tự áp giá rẻ nhất. */
  combo?: HourCombo;
};

/** Loại thuê theo URL: `kieu=gio` là combo theo giờ, `kieu=qua-dem` là combo đêm. */
export function readStayKind(params: SearchParams): StayKind {
  const kind = Array.isArray(params.kieu) ? params.kieu[0] : params.kieu;
  if (kind === "gio") return "hour";
  return kind === "qua-dem" ? "overnight" : "night";
}

/** Đọc /dat-phong?...; thiếu hay sai thì null. Chưa kiểm tra theo phòng. */
export function parseBookingQuery(params: SearchParams): BookingQuery | null {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const read = (key: string) => first(params[key]);

  if (readStayKind(params) === "hour") {
    const result = hourSchema.safeParse({
      phong: read("phong"),
      khach: read("khach"),
      kieu: read("kieu"),
      ngay: read("ngay"),
      tu: read("tu"),
      "so-gio": read("so-gio"),
      combo: read("combo"),
    });
    if (!result.success || parseIsoDate(result.data.ngay) === null) return null;
    const { phong, khach, ngay, tu } = result.data;
    return {
      roomSlug: phong,
      guests: khach,
      stay: { kind: "hour", date: ngay, startHour: tu, hours: result.data["so-gio"] },
      ...(result.data.combo && { combo: result.data.combo }),
    };
  }

  if (readStayKind(params) === "overnight") {
    const result = overnightSchema.safeParse({
      phong: read("phong"),
      khach: read("khach"),
      kieu: read("kieu"),
      ngay: read("ngay"),
    });
    if (!result.success || parseIsoDate(result.data.ngay) === null) return null;
    const { phong, khach, ngay } = result.data;
    return { roomSlug: phong, guests: khach, stay: { kind: "overnight", date: ngay } };
  }

  const result = nightSchema.safeParse({
    phong: read("phong"),
    khach: read("khach"),
    nhan: read("nhan"),
    tra: read("tra"),
  });
  if (!result.success) return null;
  const { phong, nhan, tra, khach } = result.data;
  const nights = countNights(nhan, tra);
  if (parseIsoDate(nhan) === null || nights === null || nights < 1) return null;
  return { roomSlug: phong, guests: khach, stay: { kind: "night", checkIn: nhan, checkOut: tra } };
}

type BookableRoom = {
  maxGuests: number;
  bookedNights: string[];
  hourly: HourlyWindow;
  bookedHours: BookedHours;
};

/**
 * Đơn hợp lệ với phòng: đủ chỗ, không ở quá khứ, không đè đêm hay giờ đã kín. Theo giờ còn phải
 * nằm trong khung giờ cho thuê, đủ số giờ tối thiểu, và hôm nay thì chưa qua giờ bắt đầu.
 */
export function isBookingAllowed(
  query: BookingQuery,
  room: BookableRoom,
  today: string,
  currentHour: number,
): boolean {
  if (query.guests > room.maxGuests) return false;
  const { stay } = query;
  if (stay.kind === "night") {
    return (
      stay.checkIn >= today && isRangeFree(stay.checkIn, stay.checkOut, new Set(room.bookedNights))
    );
  }
  if (stay.kind === "overnight") {
    return isOvernightAllowed(stay.date, room.bookedHours, today, currentHour);
  }
  if (stay.date < today || (stay.date === today && stay.startHour <= currentHour)) return false;
  return isSlotAllowed(stay, room.hourly, room.bookedHours);
}
