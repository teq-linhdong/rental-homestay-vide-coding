import { browserApiClient } from "@/lib/browser-api-client";

/** Kết quả đăng nhập đã gom về bốn trường hợp mà giao diện cần phân biệt. */
export type LoginResult =
  { status: "ok" } | { status: "invalid" } | { status: "locked" } | { status: "unavailable" };

/**
 * Đăng nhập admin. Cookie phiên do server đặt trong header Set-Cookie, nên hàm này không đọc token.
 * Mã 401 là sai thông tin, 429 là tài khoản đang bị khóa tạm.
 */
export async function login(input: { email: string; password: string }): Promise<LoginResult> {
  try {
    const { response } = await browserApiClient.POST("/api/v1/admin/session", { body: input });

    if (response.status === 204) {
      return { status: "ok" };
    }

    if (response.status === 401) {
      return { status: "invalid" };
    }

    if (response.status === 429) {
      return { status: "locked" };
    }

    return { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
