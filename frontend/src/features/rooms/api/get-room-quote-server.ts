import "server-only";

import type { QuoteRequest, RoomQuoteResult } from "@/features/rooms/api/get-room-quote";
import { toQuoteQuery } from "@/features/rooms/utils/quote-query";
import { apiClient } from "@/lib/api-client";

/** Báo giá từ server cho trang đặt phòng: giá do API quyết định, không tính ở giao diện. */
export async function getRoomQuoteOnServer(
  slug: string,
  request: QuoteRequest,
): Promise<RoomQuoteResult> {
  const query = toQuoteQuery(request);

  try {
    const { data, response } = await apiClient.GET("/api/v1/rooms/{slug}/quote", {
      params: { path: { slug }, query },
      cache: "no-store",
    });

    if (data) return { status: "ok", quote: data };
    if (response.status === 409) return { status: "booked" };
    if (response.status === 400) return { status: "invalid" };
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}
