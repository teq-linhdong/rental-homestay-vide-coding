"use client";

import {
  BedDouble,
  CalendarDays,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { paths } from "@/config/paths";
import { AdminSessionBar } from "@/features/admin-auth/components/admin-session-bar";
import { cn } from "@/utils/cn";

const NAV_ITEMS: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: (path: string) => boolean;
}[] = [
  {
    href: paths.adminBookings,
    label: "Đơn đặt phòng",
    icon: ClipboardList,
    active: (path) => path.startsWith(paths.adminBookings),
  },
  {
    href: paths.adminCalendar,
    label: "Lịch phòng",
    icon: CalendarDays,
    active: (path) => path.startsWith(paths.adminCalendar),
  },
  {
    href: paths.adminRooms,
    label: "Phòng và giá",
    icon: BedDouble,
    active: (path) => path.startsWith(paths.adminRooms),
  },
  {
    href: paths.adminSettings,
    label: "Cấu hình",
    icon: Settings,
    active: (path) => path.startsWith(paths.adminSettings),
  },
];

const SOON_ITEMS: { label: string; icon: LucideIcon }[] = [];

/**
 * Thanh bên quản trị: nền xanh đậm, mục đang mở được tô sáng, chân có email và đăng xuất.
 * Bấm nút thu gọn để chỉ còn biểu tượng; tên mục vẫn có cho trình đọc màn hình.
 */
export function AdminSidebar() {
  const path = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside
      id="admin-thanh-ben"
      data-collapsed={isCollapsed}
      className={cn(
        "flex w-full flex-wrap items-center gap-x-3 gap-y-2 bg-primary-deep px-4 py-3 text-primary-deep-foreground transition-[width] duration-200 motion-reduce:transition-none md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:gap-1 md:self-start md:py-6",
        isCollapsed ? "md:w-16 md:px-2" : "md:w-58 md:px-4",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 md:pb-5",
          isCollapsed ? "md:justify-center" : "md:justify-between",
        )}
      >
        {isCollapsed ? null : <p className="px-2 text-lg font-bold text-white">Happy Home</p>}
        <button
          type="button"
          aria-controls="admin-thanh-ben"
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Mở thanh bên" : "Thu gọn thanh bên"}
          title={isCollapsed ? "Mở thanh bên" : "Thu gọn thanh bên"}
          onClick={() => {
            setIsCollapsed((value) => !value);
          }}
          className="rounded-lg p-2 hover:bg-white/10"
        >
          <ToggleIcon aria-hidden="true" className="size-5" />
        </button>
      </div>
      <nav
        aria-label="Quản trị"
        className={cn(
          "flex w-full [scrollbar-width:none] gap-1 overflow-x-auto max-md:order-last md:flex-col md:overflow-visible [&::-webkit-scrollbar]:hidden",
          isCollapsed && "max-md:hidden",
        )}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = item.active(path);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl py-2 md:gap-3 md:py-2.5",
                isCollapsed ? "md:justify-center md:px-0" : "md:px-3",
                "px-3",
                isActive ? "bg-primary font-semibold text-white" : "hover:bg-white/10",
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className={cn(isCollapsed && "sr-only")}>{item.label}</span>
            </Link>
          );
        })}
        {SOON_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <span
              key={item.label}
              aria-disabled="true"
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl py-2 opacity-50 md:gap-3 md:py-2.5",
                isCollapsed ? "md:justify-center md:px-0" : "md:px-3",
                "px-3",
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className={cn(isCollapsed && "sr-only")}>{item.label}</span>
            </span>
          );
        })}
      </nav>
      <div
        className={cn(
          "text-xs opacity-80 max-md:ml-auto md:mt-auto md:pt-6",
          isCollapsed && "hidden",
        )}
      >
        <AdminSessionBar />
      </div>
    </aside>
  );
}
