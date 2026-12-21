"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { formatDate, formatHourRange, formatVnd } from "@/utils/format";

/** Thanh giá và nút đặt ở cuối màn hình điện thoại, thay chỗ thanh điều hướng dưới. */
export function RoomMobileBookingBar() {
  const {
    kind,
    range,
    slot,
    total,
    quantityLabel,
    guests,
    nightlyPriceFrom,
    hourlyPriceFrom,
    hourly,
    bookingHref,
    unavailable,
  } = useRoomBooking();
  const detail =
    kind === "hour"
      ? slot && `${formatDate(slot.date)} · ${formatHourRange(slot.startHour, slot.hours)}`
      : range.from && range.to && `${formatDate(range.from)} – ${formatDate(range.to)}`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t bg-card/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden">
      {unavailable ? (
        <>
          <p className="flex flex-col text-sm text-muted-foreground">
            <strong className="text-lg font-bold text-destructive">Phòng đã kín</strong>
            {unavailable.stay}
          </p>
          <Button size="lg" disabled>
            Đặt phòng
          </Button>
        </>
      ) : detail && total !== null && quantityLabel !== null ? (
        <>
          <p className="flex flex-col text-sm text-muted-foreground">
            <strong className="text-lg font-bold text-foreground">
              {formatVnd(total)} / {quantityLabel}
            </strong>
            {detail} · {guests} khách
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
              {formatVnd(kind === "hour" ? hourlyPriceFrom : nightlyPriceFrom)}
            </strong>{" "}
            / {kind === "hour" ? `${hourly.minHours} giờ` : "đêm"}
          </p>
          <a href="#lich" className={buttonVariants({ size: "lg" })}>
            {kind === "hour" ? "Chọn giờ" : "Chọn ngày"}
          </a>
        </>
      )}
    </div>
  );
}
