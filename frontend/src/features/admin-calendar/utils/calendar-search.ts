import { z } from "zod";

import { paths } from "@/config/paths";
import {
  CALENDAR_STATUSES,
  type CalendarStatus,
} from "@/features/admin-calendar/utils/calendar-filter";

const searchSchema = z.object({
  "co-so": z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional()
    .catch(undefined),
  tuan: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  "trang-thai": z.string().optional().catch(undefined),
});

export type CalendarSearch = {
  branch: string | undefined;
  /** Một ngày bất kỳ trong tuần cần xem; bỏ trống là tuần hiện tại. */
  week: string | undefined;
  /** Trạng thái đang lọc; rỗng là không lọc. */
  statuses: CalendarStatus[];
};

/** Đọc cơ sở, tuần và bộ lọc từ URL. Giá trị sai thì bỏ qua. */
export function parseCalendarSearch(
  raw: Record<string, string | string[] | undefined>,
): CalendarSearch {
  const parsed = searchSchema.parse({
    "co-so": raw["co-so"],
    tuan: raw.tuan,
    "trang-thai": raw["trang-thai"],
  });
  const selected = parsed["trang-thai"]?.split(",") ?? [];

  return {
    branch: parsed["co-so"],
    week: parsed.tuan,
    statuses: CALENDAR_STATUSES.map((option) => option.slug).filter((slug) =>
      selected.includes(slug),
    ),
  };
}

/** Đường dẫn lịch với cơ sở, tuần và bộ lọc. Bỏ trống thì không ghi lên URL. */
export function calendarHref(search: {
  branch?: string | undefined;
  week?: string | undefined;
  statuses?: CalendarStatus[];
}): string {
  const params = new URLSearchParams();
  if (search.branch) params.set("co-so", search.branch);
  if (search.week) params.set("tuan", search.week);
  if (search.statuses?.length) params.set("trang-thai", search.statuses.join(","));

  const query = params.toString();

  return query ? `${paths.adminCalendar}?${query}` : paths.adminCalendar;
}
