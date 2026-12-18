import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

/** Lỗi hiện ngay dưới ô nhập. Ô nhập trỏ tới đây bằng aria-describedby và đặt aria-invalid. */
export function FieldError({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-sm text-destructive", className)} {...props} />;
}
