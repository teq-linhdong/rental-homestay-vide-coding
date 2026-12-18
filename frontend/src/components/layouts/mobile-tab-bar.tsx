"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { paths } from "@/config/paths";
import { cn } from "@/utils/cn";

type Tab = { label: string; href: string; icon: ReactNode; isMain?: boolean };

const iconProps = {
  "aria-hidden": true,
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
} as const;

const tabs: Tab[] = [
  {
    label: "Trang chủ",
    href: paths.home,
    icon: (
      <svg {...iconProps}>
        <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />
      </svg>
    ),
  },
  {
    label: "Phòng",
    href: paths.rooms,
    icon: (
      <svg {...iconProps}>
        <path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M3 18v2M21 18v2M6 10V6h12v4" />
      </svg>
    ),
  },
  {
    // Giai đoạn 2.5 sẽ mở bảng chọn ngày; trước mắt dẫn sang danh sách phòng.
    label: "Tìm phòng",
    href: paths.rooms,
    isMain: true,
    icon: (
      <svg {...iconProps} strokeWidth={2.4}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    ),
  },
  {
    label: "Câu hỏi",
    href: paths.faq,
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01" />
      </svg>
    ),
  },
  {
    label: "Liên hệ",
    href: paths.contact,
    icon: (
      <svg {...iconProps}>
        <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
      </svg>
    ),
  },
];

/** Trang chi tiết phòng và đặt phòng có thanh đặt phòng riêng ở cuối màn hình. */
export function shouldHideTabBar(pathname: string): boolean {
  return pathname.startsWith(`${paths.rooms}/`) || pathname.startsWith(paths.booking);
}

export function MobileTabBar() {
  const pathname = usePathname();

  if (shouldHideTabBar(pathname)) return null;

  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur md:hidden"
    >
      <ul className="grid h-17 grid-cols-5 items-end px-1 pb-2">
        {tabs.map((tab) => {
          const isActive = !tab.isMain && pathname === tab.href;
          return (
            <li key={tab.label} className="flex justify-center">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-12 min-w-14 flex-col items-center justify-end gap-1 rounded-md text-[11px] font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isActive ? "text-primary-deep" : "text-muted-foreground",
                  tab.isMain && "text-secondary-foreground",
                )}
              >
                {tab.isMain ? (
                  <span className="-mt-6 flex size-13 items-center justify-center rounded-full border-3 border-card bg-primary text-primary-foreground shadow-lg">
                    {tab.icon}
                  </span>
                ) : (
                  tab.icon
                )}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
