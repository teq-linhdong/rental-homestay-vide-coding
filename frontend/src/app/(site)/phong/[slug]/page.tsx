import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { getRoom } from "@/features/rooms/api/get-rooms";
import { RoomDetail } from "@/features/rooms/components/room-detail";
import { parseRoomListSearch } from "@/features/rooms/utils/room-search";
import { buildRoomStructuredData } from "@/features/rooms/utils/structured-data";

export async function generateMetadata({ params }: PageProps<"/phong/[slug]">): Promise<Metadata> {
  const room = await getRoom((await params).slug);
  if (!room) return {};
  return {
    title: `${room.name} · ${room.code}`,
    // Trang có ngày và số khách trên URL, nhưng cùng một phòng: gom về một địa chỉ.
    alternates: { canonical: paths.room(room.slug) },
    description: `${room.name} tại cơ sở ${room.branch.name}, tối đa ${room.maxGuests} khách.`,
  };
}

export default async function RoomPage({ params, searchParams }: PageProps<"/phong/[slug]">) {
  const room = await getRoom((await params).slug);
  if (!room) notFound();

  return (
    <>
      <JsonLd data={buildRoomStructuredData(room, env.SITE_URL)} />
      <RoomDetail room={room} search={parseRoomListSearch(await searchParams)} />
    </>
  );
}
