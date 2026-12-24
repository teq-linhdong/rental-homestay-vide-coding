import Link from "next/link";

import { PageContainer } from "@/components/layouts/page-container";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";

export default function NotFound() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-semibold tracking-tight">Không tìm thấy trang</h1>
      <Button asChild>
        <Link href={paths.home}>Về trang chủ</Link>
      </Button>
    </PageContainer>
  );
}
