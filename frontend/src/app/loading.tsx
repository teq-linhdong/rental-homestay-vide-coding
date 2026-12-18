import { PageContainer } from "@/components/layouts/page-container";

export default function Loading() {
  return (
    <PageContainer className="min-h-dvh">
      <p role="status" className="text-lg text-muted-foreground">
        Đang tải...
      </p>
    </PageContainer>
  );
}
