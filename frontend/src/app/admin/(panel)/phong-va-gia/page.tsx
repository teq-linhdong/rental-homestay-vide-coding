import type { Metadata } from "next";

import { AdminRooms } from "@/features/admin-rooms/components/admin-rooms";

export const metadata: Metadata = {
  title: "Phòng và giá",
  robots: { index: false, follow: false },
};

export default function AdminRoomsPage() {
  return <AdminRooms />;
}
