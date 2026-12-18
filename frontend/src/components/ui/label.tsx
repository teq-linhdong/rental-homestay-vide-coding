"use client";

// Từ shadcn/ui (CLI 4.24). Đã chỉnh: chữ đậm hơn theo thiết kế.

import { Label as LabelPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/utils/cn";

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-semibold select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
