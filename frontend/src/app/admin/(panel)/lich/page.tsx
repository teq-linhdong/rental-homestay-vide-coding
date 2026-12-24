import type { Metadata } from "next";

import { AdminCalendar } from "@/features/admin-calendar/components/admin-calendar";
import { parseCalendarSearch } from "@/features/admin-calendar/utils/calendar-search";

export const metadata: Metadata = {
  title: "Lịch phòng",
  robots: { index: false, follow: false },
};

export default async function AdminCalendarPage({ searchParams }: PageProps<"/admin/lich">) {
  return <AdminCalendar search={parseCalendarSearch(await searchParams)} />;
}
