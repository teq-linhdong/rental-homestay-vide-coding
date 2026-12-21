"use client";

import { DatePicker } from "@/components/forms/date-picker";
import { DateRangePicker } from "@/components/forms/date-range-picker";
import { HourlySlotFields } from "@/features/rooms/components/hourly-slot-fields";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { RoomStayKindToggle } from "@/features/rooms/components/room-stay-kind-toggle";
import { RoomUnavailableNotice } from "@/features/rooms/components/room-unavailable-notice";
import { cn } from "@/utils/cn";
import { hourInVietnam, todayInVietnam } from "@/utils/date";
import { formatHour } from "@/utils/format";
import { normalizeSlot } from "@/utils/hourly";

/** Lịch phòng trống: ngày kín mờ và gạch ngang, không chọn được. Theo giờ thì chọn thêm giờ và số giờ. */
export function RoomAvailability() {
  const {
    kind,
    range,
    onRangeChange,
    bookedNights,
    date,
    onDateChange,
    hourly,
    bookedHours,
    hourPreference,
    onHourPreferenceChange,
    earliestHour,
    unavailable,
  } = useRoomBooking();
  const today = todayInVietnam();

  return (
    <div className="flex flex-col gap-3">
      {unavailable && <RoomUnavailableNotice unavailable={unavailable} />}
      {/* Phòng đã kín trong ngày khách chọn: khóa cả lịch lẫn bàn phím. */}
      <div
        inert={unavailable !== null}
        className={cn("flex flex-col gap-3", unavailable && "opacity-50")}
      >
        <RoomStayKindToggle className="w-full sm:w-fit" />
        {kind === "night" ? (
          <>
            <DateRangePicker
              isInline
              shouldAutoFocus={false}
              fromName="nhan"
              toName="tra"
              fromLabel="Nhận phòng"
              toLabel="Trả phòng"
              minDate={today}
              defaultValue={range}
              bookedNights={bookedNights}
              onChange={onRangeChange}
              className="rounded-xl border bg-card p-3"
            />
            <p className="text-sm text-muted-foreground">
              Ngày <span className="line-through">gạch ngang</span> là đã kín. Khách mới nhận phòng
              được đúng ngày khách cũ trả.
            </p>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
              <DatePicker
                isInline
                shouldAutoFocus={false}
                label="Ngày thuê"
                value={date}
                onChange={onDateChange}
                minDate={today}
                isDayBlocked={(day) =>
                  day >= today &&
                  normalizeSlot(
                    day,
                    hourPreference,
                    hourly,
                    bookedHours,
                    day === today ? hourInVietnam() + 1 : undefined,
                  ) === null
                }
              />
              {date !== undefined && (
                <div className="grid grid-cols-2 gap-3">
                  <HourlySlotFields
                    idPrefix="chi-tiet"
                    window={hourly}
                    booked={bookedHours}
                    date={date}
                    earliestHour={earliestHour}
                    value={hourPreference}
                    onChange={onHourPreferenceChange}
                    className="min-w-0 gap-1.5"
                  />
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Thuê trong ngày, giờ tròn, tối thiểu {hourly.minHours} giờ, từ{" "}
              {formatHour(hourly.openHour)} đến {formatHour(hourly.closeHour)}. Ngày{" "}
              <span className="line-through">gạch ngang</span> là đã kín. Giờ đang có khách ở qua
              đêm cũng không chọn được.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
