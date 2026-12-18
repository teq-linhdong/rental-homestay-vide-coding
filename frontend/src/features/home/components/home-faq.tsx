import Link from "next/link";
import type { ReactNode } from "react";

import { paths } from "@/config/paths";

/** Khối câu hỏi thường gặp ở trang chủ. Danh sách câu hỏi do `app` ghép vào qua `children`. */
export function HomeFaq({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="hoi-dap" className="flex w-full flex-col gap-4">
      <h2 id="hoi-dap" className="text-2xl font-bold tracking-tight md:text-3xl">
        Câu hỏi thường gặp
      </h2>
      {children}
      <Link
        href={paths.faq}
        className="inline-flex min-h-11 items-center rounded-md font-semibold text-primary-deep underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Xem tất cả câu hỏi
      </Link>
    </section>
  );
}
