import { browserApiClient } from "@/lib/browser-api-client";

export type BookingKind = "night" | "hour" | "overnight";

export const ALL_BOOKING_KINDS: readonly BookingKind[] = ["night", "hour", "overnight"];

/**
 * Các kiểu đặt phòng này bán, suy từ giá combo của nó. Không đọc được thì trả đủ ba kiểu;
 * API vẫn từ chối đơn của kiểu phòng không bán.
 */
export async function getRoomBookingKinds(slug: string): Promise<readonly BookingKind[]> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/rooms/{slug}", {
      params: { path: { slug } },
    });

    if (!response.ok || !data) return ALL_BOOKING_KINDS;

    const { twoHours, threeHours, fourHours, sixHours, sevenHours, overnight } = data.comboPrices;
    const hourly = [twoHours, threeHours, fourHours, sixHours, sevenHours];
    const sellsHourly = hourly.some((price) => price !== null);

    return [
      "night",
      ...(sellsHourly ? ["hour" as const] : []),
      ...(overnight === null ? [] : ["overnight" as const]),
    ];
  } catch {
    return ALL_BOOKING_KINDS;
  }
}
