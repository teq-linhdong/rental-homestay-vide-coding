"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComboPicker } from "@/features/rooms/components/combo-picker";
import { QuoteSummary } from "@/features/rooms/components/quote-summary";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { RoomStayKindToggle } from "@/features/rooms/components/room-stay-kind-toggle";
import { RoomUnavailableNotice } from "@/features/rooms/components/room-unavailable-notice";
import { cn } from "@/utils/cn";
import { formatDate, formatVnd } from "@/utils/format";

/**
 * Khung giá bên phải trên máy tính. Theo ngày thì dính theo trang; combo cao hơn màn hình nên cuộn
 * cùng trang. Điện thoại dùng `RoomMobileBookingBar`.
 */
export function RoomPricePanel() {
  const {
    kind,
    range,
    total,
    guests,
    onGuestsChange,
    maxGuests,
    nightlyPriceFrom,
    hourlyPriceFrom,
    hourlyFromHours,
    checkInTime,
    checkOutTime,
    bookingHref,
    unavailable,
  } = useRoomBooking();
  const guestOptions = Array.from({ length: maxGuests }, (_, index) => index + 1);
  const isDay = kind === "night";

  const guestField = (
    <Field className="gap-1.5">
      <FieldLabel htmlFor="chi-tiet-khach">Số khách</FieldLabel>
      <Select
        disabled={unavailable !== null}
        value={String(guests)}
        onValueChange={(value) => onGuestsChange(Number(value))}
      >
        <SelectTrigger id="chi-tiet-khach">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {guestOptions.map((count) => (
            <SelectItem key={count} value={String(count)}>
              {count} khách
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );

  return (
    <div className={cn(isDay && "sticky top-[calc(var(--header-height)+1.5rem)]")}>
      <Card className="gap-4 p-5">
        {unavailable && <RoomUnavailableNotice unavailable={unavailable} />}
        <p className="text-sm text-muted-foreground">
          Từ{" "}
          <strong className="text-2xl font-bold text-foreground">
            {formatVnd(isDay ? nightlyPriceFrom : (hourlyPriceFrom ?? nightlyPriceFrom))}
          </strong>{" "}
          / {isDay || hourlyFromHours === null ? "ngày" : `${hourlyFromHours} giờ`}
        </p>
        <RoomStayKindToggle className="w-full" disabled={unavailable !== null} />
        {isDay ? (
          <>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">
                  NHẬN PHÒNG · {checkInTime}
                </dt>
                <dd className="font-medium">
                  {range.from ? formatDate(range.from) : "Chọn trên lịch"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">
                  TRẢ PHÒNG · {checkOutTime}
                </dt>
                <dd className="font-medium">
                  {range.to ? formatDate(range.to) : "Chọn trên lịch"}
                </dd>
              </div>
            </dl>
            {guestField}
          </>
        ) : (
          <ComboPicker idPrefix="khung-combo">{guestField}</ComboPicker>
        )}
        <QuoteSummary />
        {unavailable ? (
          <Button size="lg" disabled>
            Phòng đã kín trong ngày bạn chọn
          </Button>
        ) : total === null ? (
          <Button size="lg" disabled>
            {kind === "hour" ? "Chọn ngày và giờ để đặt phòng" : "Chọn ngày để đặt phòng"}
          </Button>
        ) : (
          <Button size="lg" asChild>
            <Link href={bookingHref}>Gửi yêu cầu đặt phòng</Link>
          </Button>
        )}
        <p className="text-center text-sm text-muted-foreground">
          Chưa phải trả tiền. Chủ nhà sẽ liên hệ xác nhận.
        </p>
      </Card>
    </div>
  );
}
