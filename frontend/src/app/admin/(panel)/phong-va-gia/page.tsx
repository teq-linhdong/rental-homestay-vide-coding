import type { Metadata } from "next";

import { AdminRooms } from "@/features/admin-rooms/components/admin-rooms";
import { parseRoomListBranch } from "@/features/admin-rooms/utils/room-list-search";

export const metadata: Metadata = {
  title: "Phòng và giá",
  robots: { index: false, follow: false },
};

export default async function AdminRoomsPage({ searchParams }: PageProps<"/admin/phong-va-gia">) {
  return <AdminRooms branch={parseRoomListBranch(await searchParams)} />;
}
