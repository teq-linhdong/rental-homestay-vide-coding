import { paths } from "@/config/paths";
import type { DateRange } from "@/utils/date-range";

/** Đường dẫn sang form đặt phòng: /dat-phong?phong=&nhan=&tra=&khach= */
export function toBookingHref(roomSlug: string, range: DateRange, guests: number): string {
  const params = new URLSearchParams({ phong: roomSlug });
  if (range.from) params.set("nhan", range.from);
  if (range.to) params.set("tra", range.to);
  params.set("khach", String(guests));
  return `${paths.booking}?${params.toString()}`;
}
