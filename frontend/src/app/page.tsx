import Link from "next/link";

import { PageContainer } from "@/components/layouts/page-container";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";

export default function HomePage() {
  return (
    <PageContainer>
      <h1 className="text-4xl font-semibold tracking-tight">Happy Home</h1>
      <p className="text-lg text-muted-foreground">
        Nền tảng đã sẵn sàng. Giao diện sẽ được xây dựng ở giai đoạn 2.
      </p>
      <Button asChild>
        <Link href={paths.status}>Xem trạng thái hệ thống</Link>
      </Button>
    </PageContainer>
  );
}
