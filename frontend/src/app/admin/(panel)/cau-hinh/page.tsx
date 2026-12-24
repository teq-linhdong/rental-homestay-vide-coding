import type { Metadata } from "next";

import { AdminSettings } from "@/features/admin-settings/components/admin-settings";

export const metadata: Metadata = {
  title: "Cấu hình",
  robots: { index: false, follow: false },
};

export default function AdminSettingsPage() {
  return <AdminSettings />;
}
