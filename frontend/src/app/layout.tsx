import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";

import { MobileTabBar } from "@/components/layouts/mobile-tab-bar";
import { SiteFooter } from "@/components/layouts/site-footer";
import { SiteHeader } from "@/components/layouts/site-header";
import { env } from "@/config/env";

import { AppProvider } from "./provider";

import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

const description = "Giới thiệu và cho thuê phòng homestay.";

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: { default: "Happy Home", template: "%s | Happy Home" },
  description,
  // Bản thử mặc định không cho lập chỉ mục; ALLOW_INDEXING=true khi ra mắt.
  robots: env.ALLOW_INDEXING ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { siteName: "Happy Home", locale: "vi_VN", type: "website", description },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      {/* Chừa chỗ cho thanh điều hướng dưới trên điện thoại. */}
      <body className="flex min-h-dvh flex-col pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#noi-dung"
          className="sr-only z-50 rounded-md bg-primary font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:px-4 focus:py-3"
        >
          Bỏ qua đến nội dung chính
        </a>
        <SiteHeader />
        <main id="noi-dung" tabIndex={-1} className="flex flex-1 flex-col focus:outline-none">
          <AppProvider>{children}</AppProvider>
        </main>
        <SiteFooter />
        <MobileTabBar />
      </body>
    </html>
  );
}
