import type { ComponentProps } from "react";

import { cn } from "@/utils/cn";

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-sm text-secondary-foreground",
        className,
      )}
      {...props}
    />
  );
}
