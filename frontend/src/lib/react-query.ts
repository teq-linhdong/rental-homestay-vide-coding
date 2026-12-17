import { isServer, QueryClient } from "@tanstack/react-query";

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
  });
}

let browserQueryClient: QueryClient | undefined;

/** Server tạo client riêng cho mỗi request để không lẫn dữ liệu giữa các khách. */
export function getQueryClient() {
  if (isServer) return createQueryClient();

  browserQueryClient ??= createQueryClient();
  return browserQueryClient;
}
