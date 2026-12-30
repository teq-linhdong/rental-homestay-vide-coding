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
  const { kind, combo, comboChoices, onKindChange, onComboChange } = useRoomBooking();
  const [firstChoice] = comboChoices;
  // Phòng không bán combo nào thì chỉ đặt theo ngày, không có nút đổi.
  if (firstChoice === undefined) return null;
  const nextCombo = comboChoices.includes(combo) ? combo : firstChoice;
  return (
    <StayKindToggle
      label="Kiểu đặt"
      value={kind === "night" ? "day" : "combo"}
      options={options}
      // Đổi sang combo thì giữ combo khách đã chọn trước đó.
      onChange={(next) => (next === "day" ? onKindChange("night") : onComboChange(nextCombo))}
      disabled={disabled}
      {...(className === undefined ? {} : { className })}
    />
  );
}
