"use client";

import { ErrorMessage } from "@/components/errors/error-message";
import { PageContainer } from "@/components/layouts/page-container";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <PageContainer>
      <ErrorMessage onRetry={reset} />
    </PageContainer>
  );
}
