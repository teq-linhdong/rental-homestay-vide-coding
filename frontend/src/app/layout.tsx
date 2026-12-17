import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppProvider } from "./provider";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Happy Home", template: "%s | Happy Home" },
  description: "Giới thiệu và cho thuê phòng homestay.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
