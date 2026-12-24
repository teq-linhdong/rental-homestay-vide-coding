import { z } from "zod";

import { paths } from "@/config/paths";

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
});

export type CalendarSearch = {
  branch: string | undefined;
  /** Một ngày bất kỳ trong tuần cần xem; bỏ trống là tuần hiện tại. */
  week: string | undefined;
};

/** Đọc cơ sở và tuần từ URL. Giá trị sai thì bỏ qua. */
export function parseCalendarSearch(
  raw: Record<string, string | string[] | undefined>,
): CalendarSearch {
  const parsed = searchSchema.parse({ "co-so": raw["co-so"], tuan: raw.tuan });

  return { branch: parsed["co-so"], week: parsed.tuan };
}

/** Đường dẫn lịch với cơ sở và tuần. Bỏ trống thì không ghi lên URL. */
export function calendarHref(search: {
  branch?: string | undefined;
  week?: string | undefined;
}): string {
  const params = new URLSearchParams();
  if (search.branch) params.set("co-so", search.branch);
  if (search.week) params.set("tuan", search.week);

  const query = params.toString();

  return query ? `${paths.adminCalendar}?${query}` : paths.adminCalendar;
}
