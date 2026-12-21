import type { HourlyRule } from "@/features/rooms/types/room";
import { DEFAULT_HOURLY_WINDOW } from "@/features/rooms/utils/room-search";

/**
 * Ước tính giá một đơn theo giờ: giờ đầu + các giờ tiếp theo, không quá giá một đêm.
 * Giai đoạn 2 chỉ để giao diện có số liệu hợp lý; giá thật do API quyết định (việc 3.4).
 */
export function estimateHourlyTotal(
  rule: Pick<HourlyRule, "firstHourPrice" | "nextHourPrice">,
  hours: number,
  nightlyCap: number,
): number {
  return Math.min(rule.firstHourPrice + (hours - 1) * rule.nextHourPrice, nightlyCap);
}

/** Quy tắc giá giờ giả lập suy từ giá thấp nhất của đơn tối thiểu: giờ tiếp theo bằng 40% đơn đó. */
export function mockHourlyRule(hourlyPriceFrom: number, minHours: number): HourlyRule {
  const nextHourPrice = Math.round((hourlyPriceFrom * 0.4) / 1000) * 1000;
  return {
    ...DEFAULT_HOURLY_WINDOW,
    minHours,
    nextHourPrice,
    firstHourPrice: hourlyPriceFrom - (minHours - 1) * nextHourPrice,
  };
}
