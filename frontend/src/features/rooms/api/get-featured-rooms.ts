import "server-only";

import type { RoomSummary } from "@/features/rooms/types/room";
import { apiClient } from "@/lib/api-client";

/**
 * Phòng hiện ở trang chủ, lấy từ API. `no-store` để trang luôn lấy dữ liệu mới và không bị
 * prerender lúc build. Lỗi được ném ra để error.tsx gần nhất hiển thị.
 */
export async function getFeaturedRooms(): Promise<RoomSummary[]> {
  const { data, error } = await apiClient.GET("/api/v1/featured-rooms", { cache: "no-store" });

  if (error || !data) {
    throw new Error("Không lấy được danh sách phòng nổi bật");
  }

  return data;
}
