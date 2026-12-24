import type { AdminCalendarItem } from "@/features/admin-calendar/api/get-admin-calendar";
import { dayjs, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE } from "@/lib/dayjs";

/** Thứ Hai đầu tuần chứa ngày date (yyyy-mm-dd), tính theo giờ Việt Nam. */
export function weekStartOf(date: string): string {
  const day = dayjs.tz(date, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE);
  const offset = (day.day() + 6) % 7;

  return day.subtract(offset, "day").format(ISO_DATE_FORMAT);
}

/** Bảy ngày của tuần bắt đầu từ weekStart. */
export function weekDays(weekStart: string): string[] {
  const start = dayjs.tz(weekStart, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE);

  return Array.from({ length: 7 }, (_, i) => start.add(i, "day").format(ISO_DATE_FORMAT));
}

/** Ngày dạng dd/mm, dùng cho nhãn tuần trên lịch. */
export function dayMonth(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

/** Ngày sau weekStart n ngày, dùng cho đầu và cuối khoảng gọi API. */
export function addDays(date: string, n: number): string {
  return dayjs.tz(date, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE).add(n, "day").format(ISO_DATE_FORMAT);
}

/**
 * Khoảng chiếm lịch có phủ ngày day không. Đơn đêm tính một đêm từ trưa ngày đó đến trưa hôm sau,
 * nên ngày trả phòng (trả lúc 12:00) không bị tô. Khung giờ bắt đầu trong ngày thì luôn phủ ngày
 * đó, kể cả khi kết thúc lúc 12:00 hoặc sớm hơn.
 */
export function itemCoversDay(
  item: Pick<AdminCalendarItem, "startAt" | "endAt">,
  day: string,
): boolean {
  const dayStart = dayjs.tz(day, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE);
  const nextMidnight = dayStart.add(1, "day");
  const noon = dayStart.add(12, "hour");
  const start = dayjs(item.startAt);

  return (
    start.isBefore(nextMidnight) && (dayjs(item.endAt).isAfter(noon) || !start.isBefore(dayStart))
  );
}
