import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/config/paths";

/** Link đặt phòng thiếu hay sai thông tin, hoặc phòng không còn trống ngày đó. */
export function BookingInvalid({ backHref = paths.rooms }: { backHref?: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Chưa thể đặt phòng này</h1>
      <p className="text-muted-foreground">
        Thông tin đặt phòng chưa đủ, hoặc phòng không còn trống trong ngày bạn chọn.
      </p>
      <Link href={backHref} className={buttonVariants({ size: "lg" })}>
        Chọn phòng và ngày khác
      </Link>
    </div>
  );
}
