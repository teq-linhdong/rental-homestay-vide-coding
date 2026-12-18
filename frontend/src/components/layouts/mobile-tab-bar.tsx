"use client";

import { BedDoubleIcon, CircleHelpIcon, HouseIcon, PhoneIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { paths } from "@/config/paths";
import { cn } from "@/utils/cn";

type Tab = { label: string; href: string; icon: ReactNode; isMain?: boolean };

const iconClassName = "size-5.5";

const tabs: Tab[] = [
  {
    label: "Trang chủ",
    href: paths.home,
    icon: <HouseIcon aria-hidden="true" className={iconClassName} />,
  },
  {
    label: "Phòng",
    href: paths.rooms,
    icon: <BedDoubleIcon aria-hidden="true" className={iconClassName} />,
  },
  {
    // Dẫn sang danh sách phòng; ở đó ô tìm kiếm mở bảng chọn ngày từ dưới lên.
    label: "Tìm phòng",
    href: paths.rooms,
    isMain: true,
    icon: <SearchIcon aria-hidden="true" className={iconClassName} strokeWidth={2.4} />,
  },
  {
    label: "Câu hỏi",
    href: paths.faq,
    icon: <CircleHelpIcon aria-hidden="true" className={iconClassName} />,
  },
  {
    label: "Liên hệ",
    href: paths.contact,
    icon: <PhoneIcon aria-hidden="true" className={iconClassName} />,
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
