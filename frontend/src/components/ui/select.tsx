import type { ComponentProps } from "react";

import { fieldClassName } from "@/components/ui/input";
import { cn } from "@/utils/cn";

/** Dùng thẻ select gốc: bàn phím và trình đọc màn hình hoạt động sẵn, điện thoại hiện bảng chọn của máy. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(fieldClassName, "pr-8", className)} {...props} />;
}
