import { LoaderCircle } from "lucide-react";

import { PageContainer } from "@/components/layouts/page-container";

export default function Loading() {
  return (
    <PageContainer className="flex min-h-dvh items-center justify-center">
      <div role="status" className="text-primary">
        <LoaderCircle
          aria-hidden="true"
          className="size-10 animate-spin motion-reduce:animate-none"
        />
        <span className="sr-only">Đang tải</span>
      </div>
    </PageContainer>
  );
}
