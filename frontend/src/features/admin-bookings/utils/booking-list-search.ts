import { z } from "zod";

import { paths } from "@/config/paths";
import type { AdminBookingStatus } from "@/features/admin-bookings/api/list-admin-bookings";

const STATUSES = ["pending", "confirmed", "rejected", "cancelled", "expired", "completed"] as const;

const searchSchema = z.object({
  "co-so": z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional()
    .catch(undefined),
  trangthai: z.enum(STATUSES).optional().catch(undefined),
  trang: z.coerce.number().int().min(1).optional().catch(1),
});

export type BookingListSearch = {
  /** Slug cơ sở; undefined là mọi cơ sở. */
  branch: string | undefined;
  status: AdminBookingStatus | undefined;
  page: number;
};

/** Đọc bộ lọc từ URL. Giá trị sai thì bỏ qua, không báo lỗi. */
export function parseBookingListSearch(
  raw: Record<string, string | string[] | undefined>,
): BookingListSearch {
  const parsed = searchSchema.parse({
    "co-so": raw["co-so"],
    trangthai: raw.trangthai,
    trang: raw.trang,
  });
  return { branch: parsed["co-so"], status: parsed.trangthai, page: parsed.trang ?? 1 };
}

/** Đường dẫn danh sách đơn với bộ lọc. Trang 1 và "tất cả" không ghi lên URL. */
export function bookingListHref(search: {
  branch?: string | undefined;
  status?: AdminBookingStatus | undefined;
  page?: number | undefined;
}): string {
  const params = new URLSearchParams();
  if (search.branch) params.set("co-so", search.branch);
  if (search.status) params.set("trangthai", search.status);
  if (search.page && search.page > 1) params.set("trang", String(search.page));
  const query = params.toString();
  return query ? `${paths.adminBookings}?${query}` : paths.adminBookings;
}
