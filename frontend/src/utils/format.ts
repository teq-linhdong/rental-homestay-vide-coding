import type { Dayjs } from "@/lib/dayjs";
import { parseIsoDate } from "@/utils/date";

const vndNumber = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** Tiền VND là số nguyên, đơn vị đồng. Ví dụ 714000 → "714.000đ". */
export function formatVnd(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`Tiền VND phải là số nguyên: ${amount}`);
  }
  return `${vndNumber.format(amount)}đ`;
}

const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

function parseOrThrow(value: string): Dayjs {
  const date = parseIsoDate(value);
  if (!date) {
    throw new RangeError(`Ngày phải có dạng YYYY-MM-DD và tồn tại: ${value}`);
  }
  return date;
}

/** "2026-12-05" → "05/12/2026". */
export function formatDate(value: string): string {
  return parseOrThrow(value).format("DD/MM/YYYY");
}

/** "2026-12-20" → "CN, 20/12/2026". */
export function formatDateWithWeekday(value: string): string {
  const date = parseOrThrow(value);
  return `${weekdays[date.day()]}, ${date.format("DD/MM/YYYY")}`;
}

/** 14 → "14:00". */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** Bắt đầu 14 giờ, thuê 3 giờ → "14:00 – 17:00". */
export function formatHourRange(startHour: number, hours: number): string {
  return `${formatHour(startHour)} – ${formatHour(startHour + hours)}`;
}
