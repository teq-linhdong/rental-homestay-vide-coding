import Link from "next/link";
import type { ReactNode } from "react";

import { paths } from "@/config/paths";
import { AdminSessionBar } from "@/features/admin-auth/components/admin-session-bar";

/** Khung quản trị dùng chung. Không lập chỉ mục: thông tin khách nằm sau đăng nhập. */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row">
      <aside className="flex flex-col gap-4 md:w-48">
        <nav aria-label="Quản trị" className="flex gap-4 md:flex-col">
          <Link
            href={paths.adminBookings}
            className="rounded-md px-3 py-2 font-semibold text-primary-deep hover:bg-secondary"
          >
            Đơn đặt phòng
          </Link>
          <Link
            href={paths.adminCalendar}
            className="rounded-md px-3 py-2 font-semibold text-primary-deep hover:bg-secondary"
          >
            Lịch phòng
          </Link>
        </nav>
        <div className="md:mt-auto">
          <AdminSessionBar />
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
