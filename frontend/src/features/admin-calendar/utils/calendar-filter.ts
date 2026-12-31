import type {
  AdminCalendarItem,
  AdminCalendarRoom,
} from "@/features/admin-calendar/api/get-admin-calendar";
import { itemCoversDay } from "@/features/admin-calendar/utils/calendar-week";

/** Trạng thái lọc được trên lịch, theo thứ tự hiện nút. `slug` là giá trị trên URL. */
export const CALENDAR_STATUSES = [
  { slug: "da-xac-nhan", label: "Đã xác nhận" },
  { slug: "cho-duyet", label: "Chờ duyệt" },
  { slug: "da-khoa", label: "Đã khóa" },
  { slug: "trong", label: "Trống" },
] as const;

export type CalendarStatus = (typeof CALENDAR_STATUSES)[number]["slug"];

/** Trạng thái của một đơn hoặc một khóa trên lịch. */
export function itemStatus(item: Pick<AdminCalendarItem, "kind" | "status">): CalendarStatus {
  if (item.kind === "block") return "da-khoa";

  return item.status === "confirmed" ? "da-xac-nhan" : "cho-duyet";
}

/**
 * Phòng khớp bộ lọc trong các ngày đang xem: có ít nhất một mục thuộc trạng thái đã chọn, hoặc khi
 * chọn "Trống" thì còn ít nhất một ngày không có mục nào. Không chọn gì thì giữ mọi phòng.
 */
export function filterRooms(
  rooms: AdminCalendarRoom[],
  days: string[],
  statuses: CalendarStatus[],
): AdminCalendarRoom[] {
  if (statuses.length === 0) return rooms;

  return rooms.filter((room) =>
    days.some((day) => {
      const dayItems = room.items.filter((item) => itemCoversDay(item, day));
      if (dayItems.length === 0) return statuses.includes("trong");

      return dayItems.some((item) => statuses.includes(itemStatus(item)));
    }),
  );
}

/** Bật hoặc tắt một trạng thái, giữ đúng thứ tự của các nút. */
export function toggleStatus(statuses: CalendarStatus[], status: CalendarStatus): CalendarStatus[] {
  return CALENDAR_STATUSES.map((option) => option.slug).filter(
    (slug) => statuses.includes(slug) !== (slug === status),
  );
}
