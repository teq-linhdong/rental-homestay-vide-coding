import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/config/paths";

/**
 * Link đặt phòng thiếu hay sai thông tin, hoặc phòng không còn trống ngày đó. Trang có thể truyền
 * tiêu đề và mô tả khác, ví dụ khi chưa tính được giá.
 */
export function BookingInvalid({
  backHref = paths.rooms,
  title = "Chưa thể đặt phòng này",
  description = "Thông tin đặt phòng chưa đủ, hoặc phòng không còn trống trong ngày bạn chọn.",
}: {
  backHref?: string;
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      <Link href={backHref} className={buttonVariants({ size: "lg" })}>
        Chọn phòng và ngày khác
      </Link>
    </div>
  );
}
