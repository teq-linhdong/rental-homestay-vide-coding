import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type CurrentAdmin = components["schemas"]["AdminMe"];

/** Admin đang đăng nhập. Không có phiên thì API trả 401. */
export async function getCurrentAdmin(): Promise<AdminResult<CurrentAdmin>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/me");

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

/** Hủy phiên hiện tại và xóa cookie ở trình duyệt. */
export async function logoutAdmin(): Promise<AdminResult<null>> {
  try {
    // Mọi yêu cầu ghi trong /api/v1/admin phải có Content-Type application/json, kể cả khi không có thân.
    const { response } = await browserApiClient.DELETE("/api/v1/admin/session", {
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) return toFailure(response.status);

    return { status: "ok", data: null };
  } catch {
    return { status: "error" };
  }
}
