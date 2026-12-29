import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";

export type AdminBookingStay =
  | { kind: "night"; checkIn: string; checkOut: string }
  | { kind: "hour"; date: string; startHour: number; hours: number }
  | { kind: "overnight"; date: string };

export type AdminBookingInput = {
  roomSlug: string;
  stay: AdminBookingStay;
  guests: number;
  guest: { name: string; phone: string; notes: string | null };
  /** Khóa gửi lại: cùng khóa và cùng nội dung thì không tạo thêm đơn. */
  idempotencyKey: string;
};

/**
 * Admin tạo đơn cho khách gọi điện. Đơn không có email, chờ duyệt như đơn trên web.
 * Khoảng đã kín hoặc đã khóa trả conflict.
 */
export async function createAdminBooking(
  input: AdminBookingInput,
): Promise<AdminResult<{ code: string }>> {
  try {
    const { data, response } = await browserApiClient.POST("/api/v1/admin/bookings", {
      body: input,
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: { code: data.code } };
  } catch {
    return { status: "error" };
  }
}
