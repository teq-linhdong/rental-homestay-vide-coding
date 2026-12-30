// Riêng của dự án, không lấy từ shadcn. Bản vẽ: docs/ui/loading-states.html.
import { LoaderCircle } from "lucide-react";

import { cn } from "@/utils/cn";

/** Vòng xoay trang trí: chữ đi kèm (hoặc nhãn của `LoadingArea`) mới là thứ trình đọc màn hình đọc. */
export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn("animate-spin motion-reduce:animate-none", className)}
    />
  );
}

/** Vùng chờ dữ liệu: spinner ở giữa, `label` chỉ dành cho trình đọc màn hình. */
export function LoadingArea({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cn("flex justify-center py-10 text-primary", className)}>
      <Spinner className="size-8" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
