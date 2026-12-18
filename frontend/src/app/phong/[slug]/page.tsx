import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getRoom } from "@/features/rooms/api/get-rooms";
import { RoomDetail } from "@/features/rooms/components/room-detail";
import { parseRoomListSearch } from "@/features/rooms/utils/room-search";

export async function generateMetadata({ params }: PageProps<"/phong/[slug]">): Promise<Metadata> {
  const room = await getRoom((await params).slug);
  if (!room) return {};
  return {
    title: `${room.name} · ${room.code}`,
    description: `${room.name} tại cơ sở ${room.branch.name}, tối đa ${room.maxGuests} khách.`,
  };
}

export default async function RoomPage({ params, searchParams }: PageProps<"/phong/[slug]">) {
  const room = await getRoom((await params).slug);
  if (!room) notFound();

  return <RoomDetail room={room} search={parseRoomListSearch(await searchParams)} />;
}
