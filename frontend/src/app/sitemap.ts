import type { MetadataRoute } from "next";

import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { getRooms } from "@/features/rooms/api/get-rooms";
import { DEFAULT_SORT } from "@/features/rooms/utils/room-search";

const staticPaths = [
  paths.home,
  paths.rooms,
  paths.about,
  paths.contact,
  paths.faq,
  paths.cancellationPolicy,
  paths.privacyPolicy,
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rooms = await getRooms({ amenities: [], sort: DEFAULT_SORT });
  return [...staticPaths, ...rooms.map((room) => paths.room(room.slug))].map((path) => ({
    url: `${env.SITE_URL}${path === paths.home ? "" : path}`,
  }));
}
