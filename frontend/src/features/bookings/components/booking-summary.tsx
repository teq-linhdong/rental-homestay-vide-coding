import { Card } from "@/components/ui/card";
import type { BookingStay } from "@/features/bookings/types/booking";
import { nextDay, OVERNIGHT_END, OVERNIGHT_START } from "@/utils/combo";
import { formatDateWithWeekday, formatHour, formatVnd } from "@/utils/format";

export type BookingSummaryProps = {
  roomName: string;
  roomCode: string;
  branchName: string;
  stay: BookingStay;
  guests: number;
  /** Dòng giải thích tổng tiền, như "2 đêm", "Combo 4h" hay "Combo đêm". */
  priceLabel: string;
  total: number;
};

/** Tóm tắt đơn: phòng, thời gian, tổng tiền. Luôn hiện ở mọi bước. */
export function BookingSummary(props: BookingSummaryProps) {
  const { stay } = props;
  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{props.roomName}</h2>
        <p className="text-sm text-muted-foreground">
          {props.roomCode} · Cơ sở {props.branchName} · {props.guests} khách
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {stay.kind === "night" ? (
          <>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">NHẬN PHÒNG</dt>
              <dd className="font-medium">{formatDateWithWeekday(stay.checkIn)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">TRẢ PHÒNG</dt>
              <dd className="font-medium">{formatDateWithWeekday(stay.checkOut)}</dd>
            </div>
          </>
        ) : stay.kind === "overnight" ? (
          <>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                NHẬN PHÒNG · {formatHour(OVERNIGHT_START)}
              </dt>
              <dd className="font-medium">{formatDateWithWeekday(stay.date)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">
                TRẢ PHÒNG · {formatHour(OVERNIGHT_END)}
              </dt>
              <dd className="font-medium">{formatDateWithWeekday(nextDay(stay.date))}</dd>
            </div>
          </>
        ) : (
          <>
            <div className="col-span-2">
              <dt className="text-xs font-semibold text-muted-foreground">NGÀY THUÊ</dt>
              <dd className="font-medium">{formatDateWithWeekday(stay.date)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">NHẬN PHÒNG</dt>
              <dd className="font-medium">{formatHour(stay.startHour)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">TRẢ PHÒNG</dt>
              <dd className="font-medium">{formatHour(stay.startHour + stay.hours)}</dd>
            </div>
          </>
        )}
      </dl>
      <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{props.priceLabel}</dt>
          <dd>{formatVnd(props.total)}</dd>
        </div>
        <div className="flex justify-between gap-3 text-base font-bold">
          <dt>Tổng</dt>
          <dd>{formatVnd(props.total)}</dd>
        </div>
      </dl>
    </Card>
  );
}
