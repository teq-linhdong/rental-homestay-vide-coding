import type { ReactNode } from "react";

import { MobileTabBar } from "@/components/layouts/mobile-tab-bar";
import { SiteFooter } from "@/components/layouts/site-footer";
import { SiteHeader } from "@/components/layouts/site-header";

/** Khung của trang khách: đầu trang, chân trang và thanh tab trên điện thoại. Khu quản trị không dùng khung này. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* Chừa chỗ cho thanh điều hướng dưới trên điện thoại. */}
      <div className="flex flex-1 flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        <main id="noi-dung" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
          {children}
        </main>
        <SiteFooter />
      </div>
      <MobileTabBar />
    </>
  );
}
