import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";

export type RoomBlockStay =
  | { kind: "night"; checkIn: string; checkOut: string }
  | { kind: "hour"; date: string; startHour: number; hours: number };

/**
 * Khóa phòng: theo đêm (các đêm từ checkIn đến checkOut, không gồm) hoặc theo khung giờ trong một ngày.
 * Lý do là bắt buộc. Giờ được API tính như đơn đặt phòng.
 */
export async function createRoomBlock(input: {
  slug: string;
  stay: RoomBlockStay;
  reason: string;
}): Promise<AdminResult<null>> {
  try {
    const { response } = await browserApiClient.POST("/api/v1/admin/rooms/{slug}/blocks", {
      params: { path: { slug: input.slug } },
      body: {
        stay: input.stay,
        reason: input.reason,
      },
    });

    if (!response.ok) return toFailure(response.status);

    return { status: "ok", data: null };
  } catch {
    return { status: "error" };
  }
}

/** Mở lại một khóa. Cần Content-Type application/json kể cả khi không có thân, như mọi yêu cầu ghi của quản trị. */
export async function deleteRoomBlock(id: number): Promise<AdminResult<null>> {
  try {
    const { response } = await browserApiClient.DELETE("/api/v1/admin/room-blocks/{id}", {
      params: { path: { id } },
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) return toFailure(response.status);

    return { status: "ok", data: null };
  } catch {
    return { status: "error" };
  }
}
