"use client";

import { DateRangePicker } from "@/components/forms/date-range-picker";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { todayInVietnam } from "@/utils/date";

/** Lịch phòng trống: ngày kín mờ và gạch ngang, không chọn được. */
export function RoomAvailability() {
  const { range, onRangeChange, bookedNights } = useRoomBooking();

  return (
    <div className="flex flex-col gap-3">
      <DateRangePicker
        isInline
        shouldAutoFocus={false}
        fromName="nhan"
        toName="tra"
        fromLabel="Nhận phòng"
        toLabel="Trả phòng"
        minDate={todayInVietnam()}
        defaultValue={range}
        bookedNights={bookedNights}
        onChange={onRangeChange}
        className="rounded-xl border bg-card p-3"
      />
      <p className="text-sm text-muted-foreground">
        Ngày <span className="line-through">gạch ngang</span> là đã kín. Khách mới nhận phòng được
        đúng ngày khách cũ trả.
      </p>
    </div>
  );
}
