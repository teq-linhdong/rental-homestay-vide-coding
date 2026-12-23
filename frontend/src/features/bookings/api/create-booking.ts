"use server";

import type { BookingRequest, BookingResult } from "@/features/bookings/types/booking";
import { apiClient } from "@/lib/api-client";

/**
 * Gửi yêu cầu đặt phòng qua API. 201 là đã nhận; 409 là khoảng đã kín; mã khác (400, 404, 429)
 * hoặc lỗi mạng thì báo chung. Không ghi log thông tin khách.
 */
export async function createBooking(request: BookingRequest): Promise<BookingResult> {
  const { data, response } = await apiClient.POST("/api/v1/bookings", {
    body: request,
    cache: "no-store",
  });

  if (data) return { status: "created", code: data.code };
  if (response.status === 409) return { status: "room-unavailable" };
  return { status: "failed" };
}
