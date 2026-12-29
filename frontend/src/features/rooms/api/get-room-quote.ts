import type { RoomQuote } from "@/features/rooms/types/room";
import { toQuoteQuery } from "@/features/rooms/utils/quote-query";
import { browserApiClient } from "@/lib/browser-api-client";
import type { HourCombo } from "@/utils/combo";

/** Đơn cần báo giá. Giá luôn do API tính; frontend chỉ gửi lựa chọn của khách. */
export type QuoteRequest =
  | { kind: "night"; checkIn: string; checkOut: string }
  | {
      kind: "hour";
      date: string;
      startHour: number;
      hours: number;
      /** Combo khách chọn; API trả thêm giá theo đúng combo này để báo số tiền tiết kiệm. */
      combo?: HourCombo | undefined;
    }
  | { kind: "overnight"; date: string };

/** Kết quả báo giá. Không có giá nào được tự suy ra ở frontend. */
export type RoomQuoteResult =
  | { status: "ok"; quote: RoomQuote }
  /** API trả 409: khoảng khách chọn đã kín. */
  | { status: "booked" }
  /** API trả 400: khung giờ hoặc khoảng ngày sai. */
  | { status: "invalid" }
  /** Lỗi khác hoặc mất mạng. */
  | { status: "error" };

/** Báo giá một đơn của phòng, gọi từ trình duyệt qua cùng tên miền. */
export async function getRoomQuote(slug: string, request: QuoteRequest): Promise<RoomQuoteResult> {
  const query = toQuoteQuery(request);

  try {
    const { data, response } = await browserApiClient.GET("/api/v1/rooms/{slug}/quote", {
      params: { path: { slug }, query },
    });

    if (data) return { status: "ok", quote: data };
    if (response.status === 409) return { status: "booked" };
    if (response.status === 400) return { status: "invalid" };
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}
