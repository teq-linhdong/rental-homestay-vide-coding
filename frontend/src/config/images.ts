import type { NextConfig } from "next";

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/**
 * Cấu hình `next/image` cho ảnh trong kho lưu trữ (`STORAGE_PUBLIC_BASE_URL`).
 * Được `next.config.ts` gọi lúc build, nên đổi địa chỉ kho ảnh thì phải build lại.
 */
export function imageConfig(publicBaseUrl: string | undefined): NonNullable<NextConfig["images"]> {
  if (!publicBaseUrl) {
    return {};
  }

  const base = new URL(publicBaseUrl.replace(/\/+$/, ""));

  // Next không tối ưu ảnh từ địa chỉ nội bộ, và trong Docker `localhost` không trỏ tới MinIO.
  // Với kho ảnh dev thì để trình duyệt tải thẳng.
  if (LOCAL_HOSTS.includes(base.hostname)) {
    return { unoptimized: true };
  }

  return { remotePatterns: [new URL(`${base.href.replace(/\/+$/, "")}/**`)] };
}
