import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

// Cỡ chữ 16px để iPhone không tự phóng to khi chạm vào ô nhập.
export const fieldClassName =
  "focus-visible:ring-ring h-12 w-full min-w-0 rounded-md border border-input bg-card px-3.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 aria-invalid:border-2 aria-invalid:border-destructive";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClassName, className)} {...props} />;
}
