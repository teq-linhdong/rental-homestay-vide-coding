import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";

import type { AdminBookingDetail } from "./get-admin-booking";

export type BookingAction = "confirm" | "complete" | "reject" | "cancel";

/**
 * Đổi trạng thái đơn. Từ chối và hủy bắt buộc có lý do, hai thao tác còn lại không gửi lý do.
 * Đơn không còn ở trạng thái cho phép thì API trả 409 (conflict).
 */
export async function changeAdminBooking(input: {
  code: string;
  action: BookingAction;
  reason?: string;
}): Promise<AdminResult<AdminBookingDetail>> {
  try {
    const path = { code: input.code };
    const reason = input.reason ?? "";

    let response: Response;
    let data: AdminBookingDetail | undefined;

    if (input.action === "reject" || input.action === "cancel") {
      const result =
        input.action === "reject"
          ? await browserApiClient.POST("/api/v1/admin/bookings/{code}/reject", {
              params: { path },
              body: { reason },
            })
          : await browserApiClient.POST("/api/v1/admin/bookings/{code}/cancel", {
              params: { path },
              body: { reason },
            });
      ({ response, data } = result);
    } else {
      const result =
        input.action === "confirm"
          ? await browserApiClient.POST("/api/v1/admin/bookings/{code}/confirm", {
              params: { path },
            })
          : await browserApiClient.POST("/api/v1/admin/bookings/{code}/complete", {
              params: { path },
            });
      ({ response, data } = result);
    }

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
