import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminBookingPage = components["schemas"]["AdminBookingListPage"];
export type AdminBookingStatus = components["schemas"]["AdminBookingListItem"]["status"];

/** Lấy một trang đơn. Bỏ trống trạng thái là lấy tất cả. */
export async function listAdminBookings(input: {
  status: AdminBookingStatus | undefined;
  page: number;
}): Promise<AdminResult<AdminBookingPage>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/bookings", {
      params: {
        // Không gửi tham số trống: API lấy tất cả khi thiếu trangthai.
        query: { trang: input.page, ...(input.status ? { trangthai: input.status } : {}) },
      },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
