import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { getAllRoomSlugs } from "@/features/rooms/api/get-rooms";

const staticPaths = [
  paths.home,
  paths.rooms,
  paths.about,
  paths.contact,
  paths.faq,
  paths.cancellationPolicy,
  paths.privacyPolicy,
];

// Đọc API ở server lúc có yêu cầu: build Docker không gọi được API.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getAllRoomSlugs();
  return [...staticPaths, ...slugs.map((slug) => paths.room(slug))].map((path) => ({
    url: `${env.SITE_URL}${path === paths.home ? "" : path}`,
  }));
}
