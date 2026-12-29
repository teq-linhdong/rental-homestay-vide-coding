"use client";

import { DateRangePicker } from "@/components/forms/date-range-picker";
import { HourGrid } from "@/features/rooms/components/hour-grid";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import { RoomStayKindToggle } from "@/features/rooms/components/room-stay-kind-toggle";
import { RoomUnavailableNotice } from "@/features/rooms/components/room-unavailable-notice";
import { cn } from "@/utils/cn";
import { todayInVietnam } from "@/utils/date";

/**
 * Theo ngày: lịch phòng trống, đêm kín mờ và gạch ngang, không chọn được. Combo: các giờ còn trống
 * trong ngày, chọn combo ở khung giá (máy tính) hoặc bảng trượt (điện thoại).
 */
export function RoomAvailability() {
  const { kind, range, onRangeChange, bookedNights, unavailable } = useRoomBooking();
  const today = todayInVietnam();
  const isDay = kind === "night";

  return (
    <section id="lich" aria-labelledby="lich-tieu-de" className="flex scroll-mt-24 flex-col gap-3">
      {isDay && (
        <h2 id="lich-tieu-de" className="text-xl font-bold tracking-tight">
          Lịch phòng trống
        </h2>
      )}
      {unavailable && <RoomUnavailableNotice unavailable={unavailable} />}
      {/* Phòng đã kín trong ngày khách chọn: khóa cả lịch lẫn bàn phím. */}
      <div
        inert={unavailable !== null}
        className={cn("flex flex-col gap-3", unavailable && "opacity-50")}
      >
        {/* Máy tính đặt combo đã có nút đổi ở khung giá. */}
        <RoomStayKindToggle className={cn("w-full sm:w-fit", !isDay && "lg:hidden")} />
        {isDay ? (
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
          <HourGrid />
        )}
      </div>
    </section>
  );
}
