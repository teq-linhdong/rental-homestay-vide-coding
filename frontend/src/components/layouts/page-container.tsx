import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

/** Khung nội dung rộng tối đa 1200px, lề 16px ở điện thoại và 24px ở máy tính. */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-col items-start gap-6 px-4 py-10 md:px-6 md:py-16",
        className,
      )}
    >
      {children}
    </div>
  );
}
