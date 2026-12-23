import createClient from "openapi-fetch";

import type { paths } from "@/types/api.gen";

/**
 * Gọi API từ trình duyệt, cùng tên miền: Next rewrite `/api/*` sang Go (xem `next.config.ts`).
 * Chỉ dùng cho tương tác ở client, như đổi ngày để xem giá. Server dùng `lib/api-client`.
 * Không có `server-only` vì file này chạy trong bundle của trình duyệt.
 */
export const browserApiClient = createClient<paths>({
  baseUrl: globalThis.location?.origin ?? "",
  // Tra fetch lúc gọi để MSW trong test can thiệp được, giống `lib/api-client`.
  fetch: (request) => globalThis.fetch(request),
});
