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
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { RoomStayKindToggle } from "@/features/rooms/components/room-stay-kind-toggle";
import { RoomUnavailableNotice } from "@/features/rooms/components/room-unavailable-notice";
import { formatDate, formatHourRange, formatVnd } from "@/utils/format";

/** Khung giá dính bên phải trên máy tính. Điện thoại dùng `RoomMobileBookingBar`. */
export function RoomPricePanel() {
  const {
    kind,
    range,
    slot,
    total,
    quantityLabel,
    guests,
    onGuestsChange,
    maxGuests,
    nightlyPriceFrom,
    hourlyPriceFrom,
    hourly,
    bookingHref,
    unavailable,
    quote,
  } = useRoomBooking();
  const guestOptions = Array.from({ length: maxGuests }, (_, index) => index + 1);

  return (
    <Card className="gap-4 p-5">
      {unavailable && <RoomUnavailableNotice unavailable={unavailable} />}
      <RoomStayKindToggle className="w-full" disabled={unavailable !== null} />
      <p className="text-sm text-muted-foreground">
        Từ{" "}
        <strong className="text-2xl font-bold text-foreground">
          {formatVnd(kind === "hour" ? hourlyPriceFrom : nightlyPriceFrom)}
        </strong>{" "}
        / {kind === "hour" ? `${hourly.minHours} giờ` : "đêm"}
      </p>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {kind === "hour" ? (
          <>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">NGÀY</dt>
              <dd className="font-medium">{slot ? formatDate(slot.date) : "Chọn trên lịch"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">GIỜ</dt>
              <dd className="font-medium">
                {slot ? formatHourRange(slot.startHour, slot.hours) : "Chọn trên lịch"}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">NHẬN PHÒNG</dt>
              <dd className="font-medium">
                {range.from ? formatDate(range.from) : "Chọn trên lịch"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">TRẢ PHÒNG</dt>
              <dd className="font-medium">{range.to ? formatDate(range.to) : "Chọn trên lịch"}</dd>
            </div>
          </>
        )}
      </dl>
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
      {quote.status === "loading" && (
        <p role="status" className="text-sm text-muted-foreground">
          Đang tính giá…
        </p>
      )}
      {quote.status === "booked" && (
        <p role="alert" className="text-sm text-destructive">
          Khoảng bạn chọn vừa có khách. Hãy chọn ngày khác.
        </p>
      )}
      {quote.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          Chưa tính được giá. Hãy thử chọn lại ngày.
        </p>
      )}
      {total !== null && quantityLabel !== null && (
        <p role="status" className="flex items-baseline justify-between gap-3 border-t pt-4">
          <span className="font-semibold">Tổng {quantityLabel}</span>
          <strong className="text-xl font-bold">{formatVnd(total)}</strong>
        </p>
      )}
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
  );
}
