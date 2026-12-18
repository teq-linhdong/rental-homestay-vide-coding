import "server-only";

import { z } from "zod";

const schema = z.object({
  API_INTERNAL_URL: z.url().default("http://localhost:8080"),
  /** Địa chỉ công khai của trang, không có dấu "/" cuối. Dùng cho canonical, sitemap, ảnh chia sẻ. */
  SITE_URL: z
    .url()
    .default("http://localhost:3000")
    .transform((value) => value.replace(/\/+$/, "")),
  /** Chỉ "true" mới cho Google lập chỉ mục. Mặc định chặn, để bản thử không lọt vào kết quả tìm kiếm. */
  ALLOW_INDEXING: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export const env = schema.parse(process.env);
