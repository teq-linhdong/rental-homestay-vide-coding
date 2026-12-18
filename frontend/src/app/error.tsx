"use client";

import { ErrorMessage } from "@/components/errors/error-message";
import { PageContainer } from "@/components/layouts/page-container";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <PageContainer>
      <ErrorMessage onRetry={retry} />
    </PageContainer>
  );
}
