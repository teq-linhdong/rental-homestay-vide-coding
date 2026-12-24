import { z } from "zod";

import { paths } from "@/config/paths";
import type { AdminBookingStatus } from "@/features/admin-bookings/api/list-admin-bookings";

const STATUSES = ["pending", "confirmed", "rejected", "cancelled", "expired", "completed"] as const;

const searchSchema = z.object({
  trangthai: z.enum(STATUSES).optional().catch(undefined),
  trang: z.coerce.number().int().min(1).optional().catch(1),
});

export type BookingListSearch = {
  status: AdminBookingStatus | undefined;
  page: number;
};

/** Đọc bộ lọc từ URL. Giá trị sai thì bỏ qua, không báo lỗi. */
export function parseBookingListSearch(
  raw: Record<string, string | string[] | undefined>,
): BookingListSearch {
  const parsed = searchSchema.parse({ trangthai: raw.trangthai, trang: raw.trang });
  return { status: parsed.trangthai, page: parsed.trang ?? 1 };
}

/** Đường dẫn danh sách đơn với bộ lọc. Trang 1 và "tất cả" không ghi lên URL. */
export function bookingListHref(search: {
  status?: AdminBookingStatus | undefined;
  page?: number | undefined;
}): string {
  const params = new URLSearchParams();
  if (search.status) params.set("trangthai", search.status);
  if (search.page && search.page > 1) params.set("trang", String(search.page));
  const query = params.toString();
  return query ? `${paths.adminBookings}?${query}` : paths.adminBookings;
}
