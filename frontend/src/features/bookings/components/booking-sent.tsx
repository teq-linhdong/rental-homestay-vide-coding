import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { BookingStepper } from "@/features/bookings/components/booking-stepper";
import { CopyCodeButton } from "@/features/bookings/components/copy-code-button";

/** Bước 3: đã gửi yêu cầu, hiện mã đơn. */
export function BookingSent({ code }: { code: string }) {
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <BookingStepper current={3} />
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6">
        <CircleCheckIcon aria-hidden="true" className="size-10 text-primary-deep" />
        <h1 className="text-2xl font-bold tracking-tight">Đã gửi yêu cầu</h1>
        <p className="text-sm text-muted-foreground">Mã đơn của bạn</p>
        <p className="text-3xl font-bold tracking-wider">{code}</p>
        <CopyCodeButton code={code} />
        <p className="text-muted-foreground">
          Chủ nhà sẽ gọi xác nhận trong [thời gian]. Lưu mã này để hỏi về đơn.
        </p>
      </div>
      <Link href={paths.home} className={buttonVariants({ variant: "outline", size: "lg" })}>
        Về trang chủ
      </Link>
    </div>
  );
}
