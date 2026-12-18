import type { MetadataRoute } from "next";

import { env } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  if (!env.ALLOW_INDEXING) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dat-phong", "/status", "/api/"] },
    sitemap: `${env.SITE_URL}/sitemap.xml`,
  };
}
