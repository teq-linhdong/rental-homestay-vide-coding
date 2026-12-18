import { ISO_DATE_FORMAT } from "@/lib/dayjs";
import { parseIsoDate } from "@/utils/date";
import type { DateRangeField } from "@/utils/date-range";

/**
 * Các đêm đã có khách, dạng YYYY-MM-DD. Đêm ngày D là đêm từ ngày D sang ngày D+1.
 * Vì khoảng ở là [nhận, trả), khách mới nhận được đúng ngày khách cũ trả.
 */
export type BookedNights = ReadonlySet<string>;

/** Các đêm của khoảng [from, to), dạng YYYY-MM-DD. Ngày sai hoặc to không sau from thì trả rỗng. */
export function listNights(from: string, to: string): string[] {
  const start = parseIsoDate(from);
  const end = parseIsoDate(to);
  if (!start || !end) return [];

  const nights: string[] = [];
  for (let night = start; night.isBefore(end, "day"); night = night.add(1, "day")) {
    nights.push(night.format(ISO_DATE_FORMAT));
  }
  return nights;
}

/** Khoảng [from, to) không có đêm nào đã kín. */
export function isRangeFree(from: string, to: string, booked: BookedNights): boolean {
  return listNights(from, to).every((night) => !booked.has(night));
}

type DayRule = {
  /** Ngày cần kiểm tra, YYYY-MM-DD. */
  day: string;
  /** Ô đang chọn trên lịch: ngày nhận hay ngày trả. */
  field: DateRangeField;
  /** Ngày nhận đã chọn, nếu có. */
  from: string | undefined;
  booked: BookedNights;
  /** Ngày sớm nhất chọn được. */
  minDate?: string | undefined;
};

/**
 * Ngày này có bị khóa trên lịch không.
 * - Trước `minDate`: khóa.
 * - Chọn ngày nhận, hoặc chưa có ngày nhận: khóa khi đêm đó đã kín.
 * - Chọn ngày trả sau ngày nhận: khóa khi khoảng giữa có đêm đã kín. Ngày trả được trùng ngày
 *   nhận của khách sau, nên một ngày kín vẫn chọn làm ngày trả được nếu đêm trước đó còn trống.
 * - Chọn ngày trả nhưng ngày không sau ngày nhận: coi như chọn lại ngày nhận.
 */
export function isDayDisabled({ day, field, from, booked, minDate }: DayRule): boolean {
  if (minDate !== undefined && day < minDate) return true;
  if (field === "to" && from !== undefined && day > from) return !isRangeFree(from, day, booked);
  return booked.has(day);
}
