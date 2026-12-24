import type { ReactNode } from "react";

/** Thanh tiêu đề trên cùng của khung quản trị: bên trái là ngữ cảnh trang, bên phải là cơ sở hoặc thông tin phụ. */
export function AdminTopBar({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-7 text-[13px] text-muted-foreground">
      <div className="min-w-0 truncate">{left}</div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </header>
  );
}
