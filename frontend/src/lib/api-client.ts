import "server-only";

import createClient from "openapi-fetch";

import { env } from "@/config/env";
import type { paths } from "@/types/api.gen";

/** Gọi thẳng API từ server, không đi qua rewrite. */
export const apiClient = createClient<paths>({
  baseUrl: env.API_INTERNAL_URL,
  // Tra fetch lúc gọi để Next.js và MSW can thiệp được.
  fetch: (request) => globalThis.fetch(request),
});
