"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { ComboPicker } from "@/features/rooms/components/combo-picker";
import { QuoteSummary } from "@/features/rooms/components/quote-summary";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { RoomStayKindToggle } from "@/features/rooms/components/room-stay-kind-toggle";
import { cn } from "@/utils/cn";
import { formatOvernight } from "@/utils/combo";
import { formatDate, formatHourRange, formatVnd } from "@/utils/format";

/**
 * Thanh giá và nút đặt ở cuối màn hình điện thoại, thay chỗ thanh điều hướng dưới. Đặt combo thì
 * chọn trong bảng trượt mở từ thanh này.
 */
export function RoomMobileBookingBar() {
  const {
    kind,
    range,
    slot,
    overnightDate,
    total,
    quantityLabel,
    guests,
    nightlyPriceFrom,
    hourlyPriceFrom,
    hourlyFromHours,
    bookingHref,
    unavailable,
  } = useRoomBooking();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const isDay = kind === "night";
  let detail: string | undefined;
  if (kind === "hour") {
    detail = slot
      ? `${formatDate(slot.date)} · ${formatHourRange(slot.startHour, slot.hours)}`
      : undefined;
  } else if (kind === "overnight") {
    detail = overnightDate ? formatOvernight(overnightDate) : undefined;
  } else if (range.from && range.to) {
    detail = `${formatDate(range.from)} – ${formatDate(range.to)}`;
  }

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
          <p className="flex min-w-0 flex-col text-sm text-muted-foreground">
            <strong className="text-lg font-bold text-foreground">
              {formatVnd(total)} / {quantityLabel}
            </strong>
            <span>
              {detail} · {guests} khách
            </span>
            {!isDay && (
              <Button
                variant="link"
                className="h-auto self-start p-0"
                onClick={() => setIsSheetOpen(true)}
              >
                Đổi
              </Button>
            )}
          </p>
          <Link href={bookingHref} className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
            Đặt phòng
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Từ{" "}
            <strong className="text-lg font-bold text-foreground">
              {formatVnd(isDay ? nightlyPriceFrom : (hourlyPriceFrom ?? nightlyPriceFrom))}
            </strong>{" "}
            / {isDay || hourlyFromHours === null ? "ngày" : `${hourlyFromHours} giờ`}
          </p>
          {isDay ? (
            <a href="#lich" className={buttonVariants({ size: "lg" })}>
              Chọn ngày
            </a>
          ) : (
            <Button size="lg" onClick={() => setIsSheetOpen(true)}>
              Chọn combo
            </Button>
          )}
        </>
      )}
      <Drawer open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <DrawerContent>
          <DrawerHeader className="pb-2">
            <DrawerTitle>Chọn combo</DrawerTitle>
            <DrawerDescription className="sr-only">
              Chọn combo, ngày, giờ nhận và giờ thêm
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-3 overflow-y-auto px-4">
            <RoomStayKindToggle className="w-full shrink-0" />
            {!isDay && <ComboPicker idPrefix="bang-combo" isInline />}
            <QuoteSummary />
          </div>
          <DrawerFooter>
            <Button size="lg" onClick={() => setIsSheetOpen(false)}>
              Xong
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
