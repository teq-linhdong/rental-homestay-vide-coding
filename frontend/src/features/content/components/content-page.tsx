import type { ReactNode } from "react";

import { PageContainer } from "@/components/layouts/page-container";
import { cn } from "@/utils/cn";

/** Khung chung cho trang nội dung: tiêu đề, đoạn dẫn và phần thân dễ đọc. */
export function ContentPage({
  title,
  intro,
  isDraft = false,
  wide = false,
  children,
}: {
  title: string;
  intro?: string;
  /** Nội dung còn là bản nháp: hiện ghi chú để không ai tưởng là chính thức. */
  isDraft?: boolean;
  /** Trang cần bố cục hai cột (như câu hỏi có mục lục): rộng tới 1200px thay vì 800px. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <PageContainer
      className={cn("items-stretch gap-8 py-8 md:py-14", wide ? "max-w-[1200px]" : "max-w-[800px]")}
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
        {intro && <p className="text-lg text-muted-foreground">{intro}</p>}
        {isDraft && <PendingNote />}
      </header>
      {children}
    </PageContainer>
  );
}

/** Ghi chú cho nội dung chưa có thật. */
export function PendingNote() {
  return (
    <p
      role="note"
      className="rounded-lg border border-dashed border-primary-deep bg-secondary px-4 py-3 text-sm text-secondary-foreground"
    >
      Bản nháp: chữ trong ngoặc vuông <strong>[như thế này]</strong> là chỗ chờ nội dung thật từ chủ
      nhà.
    </p>
  );
}

export function ContentSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="flex flex-col gap-3 text-muted-foreground">{children}</div>
    </section>
  );
}
