"use client";

import { StayKindToggle } from "@/components/forms/stay-kind-toggle";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";

const options = [
  { value: "day", label: "Theo ngày" },
  { value: "combo", label: "Combo" },
] as const;

/** Nút đổi giữa đặt theo ngày và đặt combo ở trang chi tiết phòng. */
export function RoomStayKindToggle({
  className,
  disabled = false,
}: {
  className?: string;
  disabled?: boolean;
}) {
  const { kind, combo, onKindChange, onComboChange } = useRoomBooking();
  return (
    <StayKindToggle
      label="Kiểu đặt"
      value={kind === "night" ? "day" : "combo"}
      options={options}
      // Đổi sang combo thì giữ combo khách đã chọn trước đó.
      onChange={(next) => (next === "day" ? onKindChange("night") : onComboChange(combo))}
      disabled={disabled}
      {...(className === undefined ? {} : { className })}
    />
  );
}
