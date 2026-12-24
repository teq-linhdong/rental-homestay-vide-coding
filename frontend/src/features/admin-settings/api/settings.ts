import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";

export type AdminSetting = {
  key: string;
  value: string;
  description: string;
  updatedAt: string;
};

export type AffectedBooking = {
  code: string;
  roomName: string;
  status: "pending" | "confirmed";
};

/** Toàn bộ cấu hình trong bảng settings. */
export async function listSettings(): Promise<AdminResult<AdminSetting[]>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/settings");

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: data.items };
  } catch {
    return { status: "error" };
  }
}

/**
 * Sửa một cấu hình. Thay đổi chỉ áp dụng cho đơn và báo giá mới. Trả thêm các đơn theo giờ đang giữ lịch
 * nằm ngoài khung mới để cảnh báo; API không chặn việc lưu.
 */
export async function updateSetting(input: {
  key: string;
  value: string;
}): Promise<AdminResult<{ setting: AdminSetting; affectedBookings: AffectedBooking[] }>> {
  try {
    const { data, response } = await browserApiClient.PUT("/api/v1/admin/settings/{key}", {
      params: { path: { key: input.key } },
      body: { value: input.value },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
