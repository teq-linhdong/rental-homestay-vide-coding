import type { ReactNode } from "react";

/** Thanh tiêu đề trên cùng của khung quản trị: bên trái là ngữ cảnh trang, bên phải là cơ sở hoặc thông tin phụ. */
export function AdminTopBar({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border bg-card px-4 py-3 text-[13px] text-muted-foreground sm:h-16 sm:flex-nowrap sm:px-7 sm:py-0">
      <div className="min-w-0 truncate">{left}</div>
      {right ? (
        <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
          {right}
        </div>
      ) : null}
    </header>
  );
}
