import "server-only";

import type { RoomAvailability } from "@/features/rooms/types/room";
import { apiClient } from "@/lib/api-client";

/**
 * Lịch kín của phòng trong khoảng [from, to), lấy từ API. Lỗi thì ném, để error.tsx hiển thị;
 * không trả lịch rỗng vì khi đó mọi ngày sẽ trông còn trống.
 */
export async function getRoomAvailability(
  slug: string,
  from: string,
  to: string,
): Promise<RoomAvailability> {
  const { data, error } = await apiClient.GET("/api/v1/rooms/{slug}/availability", {
    params: { path: { slug }, query: { "tu-ngay": from, "den-ngay": to } },
    cache: "no-store",
  });

  if (error || !data) {
    throw new Error("Không lấy được lịch phòng");
  }

  return data;
}
