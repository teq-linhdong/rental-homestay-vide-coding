/**
 * Combo đặt phòng: combo theo giờ (2h, 4h, 7h, thêm giờ) và combo đêm. Chỉ có khung giờ và tên gọi;
 * giá do API trả về. Xem docs/design.md mục 11.
 */
import { parseIsoDate } from "@/utils/date";
import { formatDate, formatHour } from "@/utils/format";
import type { BookedHours, HourlyWindow } from "@/utils/hourly";

export type HourCombo = "2h" | "4h" | "7h";
export type ComboChoice = HourCombo | "overnight";

export const COMBO_HOURS: Record<HourCombo, number> = { "2h": 2, "4h": 4, "7h": 7 };

export const COMBO_LABELS: Record<ComboChoice, string> = {
  "2h": "Combo 2h",
  "4h": "Combo 4h",
  "7h": "Combo 7h",
  overnight: "Combo đêm",
};

export const COMBO_CHOICES: readonly ComboChoice[] = ["2h", "4h", "7h", "overnight"];

/** Combo 7h chỉ dùng trong khung này; combo đêm từ `OVERNIGHT_START` tới `OVERNIGHT_END` hôm sau. */
const SEVEN_HOUR_OPEN = 10;
const SEVEN_HOUR_CLOSE = 21;
export const OVERNIGHT_START = 21;
export const OVERNIGHT_END = 9;

/** Khung giờ chọn được cho một combo theo giờ: số giờ tối thiểu là số giờ của combo. */
export function comboWindow(window: HourlyWindow, combo: HourCombo): HourlyWindow {
  const minHours = COMBO_HOURS[combo];
  if (combo !== "7h") return { ...window, minHours };
  return {
    openHour: Math.max(window.openHour, SEVEN_HOUR_OPEN),
    closeHour: Math.min(window.closeHour, SEVEN_HOUR_CLOSE),
    minHours,
  };
}

/** Combo ứng với một khung giờ khi URL không ghi combo. */
export function comboForHours(startHour: number, hours: number): HourCombo {
  const fitsSeven = startHour >= SEVEN_HOUR_OPEN && startHour + hours <= SEVEN_HOUR_CLOSE;
  if (hours >= COMBO_HOURS["7h"] && fitsSeven) return "7h";
  return hours >= COMBO_HOURS["4h"] ? "4h" : "2h";
}

/** "Combo 4h" hoặc "Combo 4h + 2 giờ". */
export function describeCombo(combo: HourCombo, extraHours: number): string {
  return extraHours > 0 ? `${COMBO_LABELS[combo]} + ${extraHours} giờ` : COMBO_LABELS[combo];
}

/** Ngày hôm sau của một ngày YYYY-MM-DD hợp lệ. */
export function nextDay(date: string): string {
  return parseIsoDate(date)?.add(1, "day").format("YYYY-MM-DD") ?? date;
}

/** "21:00 20/12 – 09:00 21/12". */
export function formatOvernight(date: string): string {
  const short = (value: string) => formatDate(value).slice(0, 5);
  return `${formatHour(OVERNIGHT_START)} ${short(date)} – ${formatHour(OVERNIGHT_END)} ${short(nextDay(date))}`;
}

/** Phòng còn trống cả đêm: từ 21:00 ngày `date` tới 09:00 hôm sau. */
export function isOvernightFree(date: string, booked: BookedHours): boolean {
  const evening = booked[date] ?? [];
  const morning = booked[nextDay(date)] ?? [];
  return (
    evening.every((hour) => hour < OVERNIGHT_START) &&
    morning.every((hour) => hour >= OVERNIGHT_END)
  );
}

/** Còn đặt được combo đêm của ngày này: chưa qua, chưa tới giờ nhận và phòng còn trống. */
export function isOvernightAllowed(
  date: string,
  booked: BookedHours,
  today: string,
  currentHour: number,
): boolean {
  if (date < today || (date === today && currentHour >= OVERNIGHT_START)) return false;
  return isOvernightFree(date, booked);
}
