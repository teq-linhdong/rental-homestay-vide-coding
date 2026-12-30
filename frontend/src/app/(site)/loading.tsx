import { PageContainer } from "@/components/layouts/page-container";
import { LoadingArea } from "@/components/ui/spinner";

export default function Loading() {
  return (
    <PageContainer className="flex min-h-dvh items-center justify-center">
      <LoadingArea label="Đang tải" />
    </PageContainer>
  );
}
