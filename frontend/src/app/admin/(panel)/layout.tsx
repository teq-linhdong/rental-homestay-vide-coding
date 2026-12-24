import type { ReactNode } from "react";

import { AdminSidebar } from "@/features/admin-auth/components/admin-sidebar";

/** Khung quản trị dùng chung: thanh bên xanh đậm, các trang tự vẽ thanh tiêu đề. Không lập chỉ mục. */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
