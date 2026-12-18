import { PageContainer } from "@/components/layouts/page-container";

export default function Loading() {
  return (
    // Cao bằng một màn hình để chân trang nằm ngoài tầm nhìn, không bị đẩy xuống khi nội dung đến.
    <PageContainer className="min-h-dvh items-stretch">
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Đang tải phòng</span>
        <div aria-hidden="true" className="h-72 animate-pulse rounded-xl bg-muted" />
        <div aria-hidden="true" className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    </PageContainer>
  );
}
