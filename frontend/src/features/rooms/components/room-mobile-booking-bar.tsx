"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { formatDate, formatVnd } from "@/utils/format";

/** Thanh giá và nút đặt ở cuối màn hình điện thoại, thay chỗ thanh điều hướng dưới. */
export function RoomMobileBookingBar() {
  const { range, nights, guests, nightlyPriceFrom, bookingHref } = useRoomBooking();

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t bg-card/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden">
      {range.from && range.to && nights !== null ? (
        <>
          <p className="flex flex-col text-sm text-muted-foreground">
            <strong className="text-lg font-bold text-foreground">
              {formatVnd(nightlyPriceFrom * nights)} / {nights} đêm
            </strong>
            {formatDate(range.from)} – {formatDate(range.to)} · {guests} khách
          </p>
          <Link href={bookingHref} className={buttonVariants({ size: "lg" })}>
            Đặt phòng
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Từ{" "}
            <strong className="text-lg font-bold text-foreground">
              {formatVnd(nightlyPriceFrom)}
            </strong>{" "}
            / đêm
          </p>
          <a href="#lich" className={buttonVariants({ size: "lg" })}>
            Chọn ngày
          </a>
        </>
      )}
    </div>
  );
}
