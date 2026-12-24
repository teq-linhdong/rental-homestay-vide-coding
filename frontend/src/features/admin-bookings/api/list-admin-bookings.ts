import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminBookingPage = components["schemas"]["AdminBookingListPage"];
export type AdminBookingStatus = components["schemas"]["AdminBookingListItem"]["status"];

/** Lấy một trang đơn. Bỏ trống cơ sở hoặc trạng thái là lấy tất cả. */
export async function listAdminBookings(input: {
  branch: string | undefined;
  status: AdminBookingStatus | undefined;
  page: number;
}): Promise<AdminResult<AdminBookingPage>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/bookings", {
      params: {
        // Không gửi tham số trống: API lấy tất cả khi thiếu co-so hoặc trangthai.
        query: {
          trang: input.page,
          ...(input.branch ? { "co-so": input.branch } : {}),
          ...(input.status ? { trangthai: input.status } : {}),
        },
      },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
