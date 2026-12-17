import "server-only";

import { apiClient } from "@/lib/api-client";

const TIMEOUT_MS = 5_000;

export type Readiness = "ready" | "database-unavailable" | "api-unreachable";

/** Lỗi kết nối là một trạng thái cần hiển thị, nên hàm này không ném lỗi. */
export async function getReadiness(): Promise<Readiness> {
  try {
    const { response } = await apiClient.GET("/readyz", {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (response.ok) return "ready";
    return response.status === 503 ? "database-unavailable" : "api-unreachable";
  } catch {
    return "api-unreachable";
  }
}
