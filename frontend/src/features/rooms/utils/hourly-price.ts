import type { HourlyRule } from "@/features/rooms/types/room";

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
