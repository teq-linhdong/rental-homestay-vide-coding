import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminBookingDetail = components["schemas"]["AdminBookingDetail"];
export type AdminBookingHistoryEntry = components["schemas"]["AdminBookingHistoryEntry"];

/** Chi tiết đơn, gồm thông tin khách. */
export async function getAdminBooking(code: string): Promise<AdminResult<AdminBookingDetail>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/bookings/{code}", {
      params: { path: { code } },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

/** Lịch sử đổi trạng thái của đơn, cũ trước mới sau. */
export async function listAdminBookingHistory(
  code: string,
): Promise<AdminResult<AdminBookingHistoryEntry[]>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/bookings/{code}/history", {
      params: { path: { code } },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
