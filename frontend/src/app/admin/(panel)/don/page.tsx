import type { Metadata } from "next";

import { AdminBookingList } from "@/features/admin-bookings/components/admin-booking-list";
import { parseBookingListSearch } from "@/features/admin-bookings/utils/booking-list-search";

export const metadata: Metadata = {
  title: "Đơn đặt phòng",
  robots: { index: false, follow: false },
};

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/don">) {
  return <AdminBookingList search={parseBookingListSearch(await searchParams)} />;
}
