"use client";

import { StayKindToggle } from "@/components/forms/stay-kind-toggle";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";

const options = [
  { value: "night", label: "Theo đêm" },
  { value: "hour", label: "Theo giờ" },
] as const;

/** Nút đổi giữa thuê theo đêm và theo giờ ở trang chi tiết phòng. */
export function RoomStayKindToggle({
  className,
  disabled = false,
}: {
  className?: string;
  disabled?: boolean;
}) {
  const { kind, onKindChange } = useRoomBooking();
  return (
    <StayKindToggle
      label="Kiểu thuê"
      value={kind}
      options={options}
      onChange={onKindChange}
      disabled={disabled}
      {...(className === undefined ? {} : { className })}
    />
  );
}
