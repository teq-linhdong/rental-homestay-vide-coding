import { Card } from "@/components/ui/card";
import { formatDateWithWeekday, formatVnd } from "@/utils/format";

export type BookingSummaryProps = {
  roomName: string;
  roomCode: string;
  branchName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyPrice: number;
};

/** Tóm tắt đơn: phòng, ngày, tổng tiền. Luôn hiện ở mọi bước. */
export function BookingSummary(props: BookingSummaryProps) {
  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{props.roomName}</h2>
        <p className="text-sm text-muted-foreground">
          {props.roomCode} · Cơ sở {props.branchName} · {props.guests} khách
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">NHẬN PHÒNG</dt>
          <dd className="font-medium">{formatDateWithWeekday(props.checkIn)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground">TRẢ PHÒNG</dt>
          <dd className="font-medium">{formatDateWithWeekday(props.checkOut)}</dd>
        </div>
      </dl>
      <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">
            {formatVnd(props.nightlyPrice)} × {props.nights} đêm
          </dt>
          <dd>{formatVnd(props.nightlyPrice * props.nights)}</dd>
        </div>
        <div className="flex justify-between gap-3 text-base font-bold">
          <dt>Tổng</dt>
          <dd>{formatVnd(props.nightlyPrice * props.nights)}</dd>
        </div>
      </dl>
    </Card>
  );
}
