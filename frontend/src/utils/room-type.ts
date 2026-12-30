import type { components } from "@/types/api.gen";

export type RoomType = components["schemas"]["RoomType"];

/** Tên hiển thị của bốn loại phòng, theo thứ tự trong ô chọn. */
export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  standard: "Standard",
  deluxe: "Deluxe",
  premium: "Premium",
  "family-sky-villa": "Family Sky Villa",
};

export const ROOM_TYPES = Object.keys(ROOM_TYPE_LABELS) as [RoomType, ...RoomType[]];
