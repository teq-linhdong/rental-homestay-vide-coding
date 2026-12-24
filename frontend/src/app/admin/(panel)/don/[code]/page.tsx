import type { Metadata } from "next";

import { AdminBookingDetail } from "@/features/admin-bookings/components/admin-booking-detail";

export const metadata: Metadata = {
  title: "Chi tiết đơn",
  robots: { index: false, follow: false },
};

export default async function AdminBookingPage({ params }: PageProps<"/admin/don/[code]">) {
  const { code } = await params;
  return <AdminBookingDetail code={code} />;
}
