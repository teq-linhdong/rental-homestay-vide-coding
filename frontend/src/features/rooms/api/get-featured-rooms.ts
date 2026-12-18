import "server-only";

import { mockRooms } from "@/features/rooms/mocks/rooms";
import type { RoomSummary } from "@/features/rooms/types/room";

const FEATURED_LIMIT = 3;

/** Phòng hiện ở trang chủ. Giai đoạn 2 trả dữ liệu mock; việc 3.2 đổi sang gọi API. */
export async function getFeaturedRooms(): Promise<RoomSummary[]> {
  return Promise.resolve(mockRooms.slice(0, FEATURED_LIMIT));
}
