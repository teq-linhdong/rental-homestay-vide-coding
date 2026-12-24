"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { paths } from "@/config/paths";
import { AdminSessionBar } from "@/features/admin-auth/components/admin-session-bar";

const NAV_ITEMS: { href: string; label: string; active: (path: string) => boolean }[] = [
  {
    href: paths.adminBookings,
    label: "Đơn đặt phòng",
    active: (path) => path.startsWith(paths.adminBookings),
  },
  {
    href: paths.adminCalendar,
    label: "Lịch phòng",
    active: (path) => path.startsWith(paths.adminCalendar),
  },
];

/** Thanh bên quản trị: nền xanh đậm, mục đang mở được tô sáng, chân có email và đăng xuất. */
export function AdminSidebar() {
  const path = usePathname();

  return (
    <aside className="flex w-full flex-col gap-1 bg-primary-deep px-4 py-6 text-primary-deep-foreground md:min-h-dvh md:w-58">
      <p className="px-2 pb-5 text-lg font-bold text-white">Happy Home</p>
      <nav aria-label="Quản trị" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.active(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "rounded-xl bg-primary px-3 py-2.5 font-semibold text-white"
                  : "rounded-xl px-3 py-2.5 hover:bg-white/10"
              }
            >
              {item.label}
            </Link>
          );
        })}
        <span aria-disabled="true" className="rounded-xl px-3 py-2.5 opacity-50">
          Phòng và giá
        </span>
        <span aria-disabled="true" className="rounded-xl px-3 py-2.5 opacity-50">
          Cấu hình
        </span>
      </nav>
      <div className="mt-auto pt-6 text-xs opacity-80">
        <AdminSessionBar />
      </div>
    </aside>
  );
}
