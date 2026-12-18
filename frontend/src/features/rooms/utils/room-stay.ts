import { z } from "zod";

import { paths } from "@/config/paths";
import { MAX_GUESTS, type SearchParams } from "@/features/rooms/utils/room-search";
import { isRangeFree } from "@/utils/availability";
import { countNights, parseIsoDate } from "@/utils/date";
import type { DateRange } from "@/utils/date-range";

/** Đường dẫn sang form đặt phòng: /dat-phong?phong=&nhan=&tra=&khach= */
export function toBookingHref(roomSlug: string, range: DateRange, guests: number): string {
  const params = new URLSearchParams({ phong: roomSlug });
  if (range.from) params.set("nhan", range.from);
  if (range.to) params.set("tra", range.to);
  params.set("khach", String(guests));
  return `${paths.booking}?${params.toString()}`;
}

const bookingQuerySchema = z.object({
  phong: z.string().regex(/^[a-z0-9-]+$/),
  nhan: z.iso.date(),
  tra: z.iso.date(),
  khach: z.coerce.number().int().min(1).max(MAX_GUESTS),
});

export type BookingQuery = { roomSlug: string; checkIn: string; checkOut: string; guests: number };

/** Đọc /dat-phong?phong=&nhan=&tra=&khach=; thiếu hay sai thì null. Chưa kiểm tra theo phòng. */
export function parseBookingQuery(params: SearchParams): BookingQuery | null {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const result = bookingQuerySchema.safeParse({
    phong: first(params.phong),
    nhan: first(params.nhan),
    tra: first(params.tra),
    khach: first(params.khach),
  });
  if (!result.success) return null;
  const { phong, nhan, tra, khach } = result.data;
  const nights = countNights(nhan, tra);
  if (parseIsoDate(nhan) === null || nights === null || nights < 1) return null;
  return { roomSlug: phong, checkIn: nhan, checkOut: tra, guests: khach };
}

/** Đơn hợp lệ với phòng: đủ chỗ, ngày không đè đêm đã kín, không ở quá khứ. */
export function isBookingAllowed(
  query: BookingQuery,
  room: { maxGuests: number; bookedNights: string[] },
  today: string,
): boolean {
  return (
    query.guests <= room.maxGuests &&
    query.checkIn >= today &&
    isRangeFree(query.checkIn, query.checkOut, new Set(room.bookedNights))
  );
}
