import type { Metadata } from "next";
import { connection } from "next/server";

import { PageContainer } from "@/components/layouts/page-container";
import { getReadiness } from "@/features/health/api/get-readiness";
import { ReadinessStatus } from "@/features/health/components/readiness-status";
import { RefreshButton } from "@/features/health/components/refresh-button";

export const metadata: Metadata = {
  title: "Trạng thái hệ thống",
  robots: { index: false },
};

export default async function StatusPage() {
  // Luôn kiểm tra lúc có request, không dựng sẵn lúc build.
  await connection();
  const readiness = await getReadiness();

  return (
    <PageContainer>
      <h1 className="text-3xl font-semibold tracking-tight">Trạng thái hệ thống</h1>
      <ReadinessStatus readiness={readiness} />
      <RefreshButton />
    </PageContainer>
  );
}
