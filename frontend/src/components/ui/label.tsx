import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

export function Label({ className, ...props }: ComponentProps<"label">) {
  // eslint-disable-next-line jsx-a11y/label-has-associated-control -- ô nhập được gắn qua htmlFor hoặc children ở nơi dùng.
  return <label className={cn("text-sm font-semibold", className)} {...props} />;
}
