import type { NextConfig } from "next";

import { imageConfig } from "./src/config/images";

const apiUrl = process.env.API_INTERNAL_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Luôn đặt metadata trong <head>. Mặc định Next stream metadata của trang động xuống <body>,
  // Lighthouse không đọc được nên báo trang chi tiết phòng thiếu mô tả.
  htmlLimitedBots: /.*/,
  images: imageConfig(process.env.STORAGE_PUBLIC_BASE_URL),
  // Trình duyệt gọi API qua cùng tên miền. Đích này được cố định lúc build.
  rewrites: () => Promise.resolve([{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }]),
};

export default nextConfig;
