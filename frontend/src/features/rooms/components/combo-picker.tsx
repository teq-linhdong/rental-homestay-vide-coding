"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import type { ReactNode } from "react";

import { DatePicker } from "@/components/forms/date-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { HourlySlotFields } from "@/features/rooms/components/hourly-slot-fields";
import { useRoomBooking } from "@/features/rooms/components/room-booking-provider";
import type { ComboPrices } from "@/features/rooms/types/room";
import { cn } from "@/utils/cn";
import {
  COMBO_CHOICES,
  COMBO_HOURS,
  COMBO_LABELS,
  comboWindow,
  isOvernightAllowed,
  type ComboChoice,
} from "@/utils/combo";
import { hourInVietnam, todayInVietnam } from "@/utils/date";
import { formatHour, formatVnd } from "@/utils/format";
import { normalizeSlot, type HourlyWindow } from "@/utils/hourly";

const PRICE_KEYS = {
  "2h": "twoHours",
  "4h": "fourHours",
  "7h": "sevenHours",
  overnight: "overnight",
} as const satisfies Record<ComboChoice, keyof ComboPrices>;

function comboNote(combo: ComboChoice, room: HourlyWindow): string {
  if (combo === "overnight") return "21:00 đến 09:00 sáng hôm sau";
  const slotWindow = comboWindow(room, combo);
  const open = formatHour(slotWindow.openHour);
  const close = formatHour(slotWindow.closeHour);
  if (combo === "7h") return `Trong ngày, ${open}–${close}`;
  return `Bắt đầu từ ${open}, kết thúc trước ${close}`;
}

/** Chọn combo, ngày, giờ nhận và giờ thêm. `children` nằm giữa ô giờ và phần giờ thêm. */
export function ComboPicker({
  idPrefix,
  isInline = false,
  children,
}: {
  idPrefix: string;
  /** Lịch hiện sẵn, dùng trong bảng trượt trên điện thoại. */
  isInline?: boolean;
  children?: ReactNode;
}) {
  const {
    combo,
    onComboChange,
    comboPrices,
    hourly,
    bookedHours,
    date,
    onDateChange,
    startHour,
    onStartHourChange,
    extraHours,
    onExtraHoursChange,
    canAddHour,
    earliestHour,
    unavailable,
  } = useRoomBooking();
  const today = todayInVietnam();
  const isOvernight = combo === "overnight";
  const slotWindow = comboWindow(hourly, isOvernight ? "2h" : combo);
  const disabled = unavailable !== null;

  function isDayBlocked(day: string): boolean {
    if (day < today) return false;
    if (isOvernight) return !isOvernightAllowed(day, bookedHours, today, hourInVietnam());
    const earliest = day === today ? hourInVietnam() + 1 : undefined;
    const preferred = { startHour, hours: slotWindow.minHours };
    return normalizeSlot(day, preferred, slotWindow, bookedHours, earliest) === null;
  }

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        aria-label="Combo"
        value={combo}
        onValueChange={(next) => {
          const picked = COMBO_CHOICES.find((choice) => choice === next);
          if (picked) onComboChange(picked);
        }}
        disabled={disabled}
        className="gap-2"
      >
        {COMBO_CHOICES.map((choice) => (
          <Label
            key={choice}
            htmlFor={`${idPrefix}-${choice}`}
            className={cn(
              "flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 font-normal",
              choice === combo && "border-primary bg-accent ring-1 ring-primary",
            )}
          >
            <RadioGroupItem id={`${idPrefix}-${choice}`} value={choice} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-semibold">{COMBO_LABELS[choice]}</span>
              <span className="text-xs text-muted-foreground">{comboNote(choice, hourly)}</span>
            </span>
            <span className="font-semibold">{formatVnd(comboPrices[PRICE_KEYS[choice]])}</span>
          </Label>
        ))}
      </RadioGroup>
      <div className={cn("grid gap-3", !isOvernight && !isInline && "grid-cols-2")}>
        <DatePicker
          isInline={isInline}
          shouldAutoFocus={false}
          label={isOvernight ? "Ngày nhận" : "Ngày"}
          value={date}
          onChange={onDateChange}
          minDate={today}
          isDayBlocked={isDayBlocked}
        />
        {!isOvernight && (
          <HourlySlotFields
            isHoursHidden
            idPrefix={`${idPrefix}-gio`}
            window={slotWindow}
            booked={bookedHours}
            date={date}
            earliestHour={earliestHour}
            value={{ startHour, hours: COMBO_HOURS[combo] + extraHours }}
            onChange={(value) => onStartHourChange(value.startHour)}
            className="min-w-0 gap-1.5"
          />
        )}
      </div>
      {isOvernight && date !== undefined && isDayBlocked(date) && (
        <p role="status" className="text-sm font-semibold text-destructive">
          Đêm này đã kín hoặc đã qua giờ nhận. Chọn ngày khác.
        </p>
      )}
      {children}
      {!isOvernight && (
        <div role="group" aria-label="Giờ thêm" className="flex items-center justify-between gap-3">
          <span>
            Thêm giờ{" "}
            <span className="text-xs text-muted-foreground">
              ({formatVnd(comboPrices.extraHour)}/giờ)
            </span>
          </span>
          <span className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Bớt giờ"
              disabled={disabled || extraHours === 0}
              onClick={() => onExtraHoursChange(extraHours - 1)}
            >
              <MinusIcon aria-hidden="true" />
            </Button>
            <output aria-label="Số giờ thêm" className="min-w-4 text-center font-semibold">
              {extraHours}
            </output>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Thêm giờ"
              disabled={disabled || !canAddHour}
              onClick={() => onExtraHoursChange(extraHours + 1)}
            >
              <PlusIcon aria-hidden="true" />
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}
