"use client";

import { Spinner } from "@/components/ui/spinner";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import type { RoomQuote } from "@/features/rooms/types/room";
import {
  COMBO_HOURS,
  COMBO_LABELS,
  describeCombo,
  formatOvernight,
  offeredHourCombos,
} from "@/utils/combo";
import { formatDate, formatHourRange, formatVnd } from "@/utils/format";

type HourQuote = Extract<RoomQuote, { kind: "hour" }>;

function describeApplied(quote: HourQuote): string {
  return quote.appliedCombo === "day"
    ? "giá một ngày"
    : describeCombo(quote.appliedCombo, quote.extraHours);
}

/** Trạng thái và chi tiết báo giá của lựa chọn hiện tại. Mọi số tiền đều lấy từ API. */
export function QuoteSummary() {
  const { quote, combo, comboPrices, total, quantityLabel, kind } = useRoomBooking();

  const hourCount =
    quote.status === "ready" && quote.quote.kind === "hour" ? quote.quote.hours : null;

  return (
    <>
      {quote.status === "loading" && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-4" />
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
      {quote.status === "ready" && quote.quote.kind === "night" && (
        <ul aria-label="Giá từng đêm" className="flex flex-col gap-2 text-muted-foreground">
          {quote.quote.lines.map((line) => (
            <li key={line.stayDate} className="flex justify-between gap-3">
              <span>Đêm {formatDate(line.stayDate).slice(0, 5)}</span>
              <span>{formatVnd(line.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {quote.status === "ready" && quote.quote.kind === "hour" && combo !== "overnight" && (
        <>
          {quote.quote.chosenPrice !== null && quote.quote.chosenPrice > quote.quote.totalPrice && (
            <p role="status" className="rounded-lg bg-accent px-3 py-2.5 text-sm text-primary-deep">
              Đã áp giá <strong>{describeApplied(quote.quote)}</strong> vì rẻ hơn{" "}
              {describeCombo(combo, quote.quote.hours - COMBO_HOURS[combo])}, tiết kiệm{" "}
              {formatVnd(quote.quote.chosenPrice - quote.quote.totalPrice)}.
            </p>
          )}
          {quote.quote.appliedCombo !== "day" &&
            quote.quote.hours < COMBO_HOURS[quote.quote.appliedCombo] &&
            !offeredHourCombos(comboPrices).some((sold) => COMBO_HOURS[sold] === hourCount) && (
              <p
                role="status"
                className="rounded-lg bg-accent px-3 py-2.5 text-sm text-primary-deep"
              >
                Phòng này không có combo {quote.quote.hours} giờ. Thuê {quote.quote.hours} giờ tính
                giá <strong>{COMBO_LABELS[quote.quote.appliedCombo]}</strong>.
              </p>
            )}
          <p className="flex justify-between gap-3 text-muted-foreground">
            <span>
              {formatHourRange(quote.quote.startHour, quote.quote.hours)} ({quote.quote.hours} giờ)
            </span>
            <span>
              {quote.quote.chosenPrice !== null &&
                quote.quote.chosenPrice > quote.quote.totalPrice && (
                  <s className="mr-1">{formatVnd(quote.quote.chosenPrice)}</s>
                )}
              {formatVnd(quote.quote.totalPrice)}
            </span>
          </p>
        </>
      )}
      {quote.status === "ready" &&
        quote.quote.kind === "overnight" &&
        quote.quote.totalPrice < (comboPrices.overnight ?? 0) && (
          <p role="status" className="rounded-lg bg-accent px-3 py-2.5 text-sm text-primary-deep">
            Đã áp <strong>giá một ngày</strong> vì rẻ hơn combo đêm.
          </p>
        )}
      {quote.status === "ready" && quote.quote.kind === "overnight" && (
        <p className="flex justify-between gap-3 text-muted-foreground">
          <span>{formatOvernight(quote.quote.date)}</span>
          <span>{formatVnd(quote.quote.totalPrice)}</span>
        </p>
      )}
      {total !== null && quantityLabel !== null && (
        <p role="status" className="flex items-baseline justify-between gap-3 border-t pt-4">
          <span className="font-semibold">
            {kind === "night" ? `Tổng ${quantityLabel}` : "Tổng"}
          </span>
          <strong className="text-xl font-bold">{formatVnd(total)}</strong>
        </p>
      )}
    </>
  );
}
