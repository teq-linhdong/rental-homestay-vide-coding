import { cn } from "@/utils/cn";

/** Chỗ giữ cho ảnh khi chưa có ảnh thật. Chỉ để trang trí nên ẩn với trình đọc màn hình. */
export function ImagePlaceholder({ label, className }: { label: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center bg-secondary text-sm text-secondary-foreground",
        className,
      )}
    >
      {label}
    </div>
  );
}
