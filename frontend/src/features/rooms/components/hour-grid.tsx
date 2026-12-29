"use client";

import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { cn } from "@/utils/cn";
import { OVERNIGHT_START } from "@/utils/combo";
import { hourInVietnam, todayInVietnam } from "@/utils/date";
import { formatDate, formatHour, formatHourRange } from "@/utils/format";
import { slotHours } from "@/utils/hourly";

/** Giờ còn trống của ngày đang chọn (chưa chọn thì hôm nay). Chỉ để xem, chọn ở khung đặt phòng. */
export function HourGrid() {
  const { date, hourly, bookedHours, slot, overnightDate } = useRoomBooking();
  const today = todayInVietnam();
  const day = date ?? today;
  const booked = new Set(bookedHours[day] ?? []);
  const earliest = day === today ? hourInVietnam() + 1 : hourly.openHour;
  const selected = new Set(
    slot
      ? slotHours(slot.startHour, slot.hours)
      : overnightDate
        ? slotHours(OVERNIGHT_START, hourly.closeHour - OVERNIGHT_START)
        : [],
  );
  const hours = slotHours(hourly.openHour, hourly.closeHour - hourly.openHour);
  const title = `Giờ còn trống ngày ${formatDate(day).slice(0, 5)}`;

  return (
    <div className="flex flex-col gap-3">
      <h2 id="lich-tieu-de" className="text-xl font-bold tracking-tight">
        {title}
      </h2>
      <ul aria-label={title} className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {hours.map((hour) => {
          const isBusy = booked.has(hour) || hour < earliest;
          const isSelected = !isBusy && selected.has(hour);
          return (
            <li
              key={hour}
              className={cn(
                "rounded-lg border bg-card py-2 text-center text-sm font-medium",
                isBusy && "bg-muted text-muted-foreground line-through",
                isSelected && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {formatHour(hour)}
              {isBusy && <span className="sr-only">, không còn trống</span>}
              {isSelected && <span className="sr-only">, đang chọn</span>}
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted-foreground">
        <span className="line-through">Gạch ngang</span> là giờ đã có khách hoặc đã qua.
        {slot && ` Xanh là ${formatHourRange(slot.startHour, slot.hours)} đang chọn.`}
      </p>
    </div>
  );
}
