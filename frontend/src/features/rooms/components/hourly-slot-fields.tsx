"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatHour } from "@/utils/format";
import {
  listDurations,
  listStartHours,
  normalizeSlot,
  type BookedHours,
  type HourlyWindow,
} from "@/utils/hourly";

type HourlySlotFieldsProps = {
  idPrefix: string;
  window: HourlyWindow;
  /** Giờ đã kín theo ngày; bỏ trống khi chưa chọn phòng. */
  booked?: BookedHours;
  /** Ngày đang chọn; chưa chọn thì mọi giờ trong khung đều chọn được. */
  date: string | undefined;
  /** Giờ sớm nhất chọn được (hôm nay: sau giờ hiện tại). */
  earliestHour?: number | undefined;
  value: { startHour: number; hours: number };
  onChange: (value: { startHour: number; hours: number }) => void;
  /** Có tên thì hai ô gửi kèm form qua ô ẩn. */
  startName?: string;
  hoursName?: string;
  className?: string;
  /** Combo đã định số giờ: chỉ hiện ô giờ nhận. */
  isHoursHidden?: boolean;
};

const noBooked: BookedHours = {};
/** Ngày giả khi khách chưa chọn ngày: không có giờ kín nào. */
const ANY_DAY = "";

/** Chọn giờ bắt đầu và số giờ. Giờ kín bị bỏ khỏi danh sách; số giờ chỉ tới chỗ trống liên tiếp. */
export function HourlySlotFields({
  idPrefix,
  window,
  booked = noBooked,
  date,
  earliestHour,
  value,
  onChange,
  startName,
  hoursName,
  className,
  isHoursHidden = false,
}: HourlySlotFieldsProps) {
  const day = date ?? ANY_DAY;
  const slot = normalizeSlot(day, value, window, booked, earliestHour);
  const starts = listStartHours(day, window, booked, earliestHour);

  if (slot === null) {
    return (
      <p role="status" className="col-span-full text-sm font-semibold text-destructive">
        Ngày này đã kín hoặc đã hết giờ cho thuê. Chọn ngày khác.
      </p>
    );
  }

  const durations = listDurations(day, slot.startHour, window, booked);

  return (
    <>
      <Field className={className}>
        <FieldLabel htmlFor={`${idPrefix}-tu`}>Giờ nhận</FieldLabel>
        <Select
          name={startName}
          value={String(slot.startHour)}
          onValueChange={(next) => onChange({ startHour: Number(next), hours: slot.hours })}
        >
          <SelectTrigger id={`${idPrefix}-tu`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {starts.map((hour) => (
              <SelectItem key={hour} value={String(hour)}>
                {formatHour(hour)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {!isHoursHidden && (
        <Field className={className}>
          <FieldLabel htmlFor={`${idPrefix}-so-gio`}>Số giờ</FieldLabel>
          <Select
            name={hoursName}
            value={String(slot.hours)}
            onValueChange={(next) => onChange({ startHour: slot.startHour, hours: Number(next) })}
          >
            <SelectTrigger id={`${idPrefix}-so-gio`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {durations.map((hours) => (
                <SelectItem key={hours} value={String(hours)}>
                  {hours} giờ
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    </>
  );
}
