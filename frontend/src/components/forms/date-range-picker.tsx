"use client";

import { CalendarDaysIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { vi } from "react-day-picker/locale";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/use-media-query";
import { isDayDisabled, isRangeFree } from "@/utils/availability";
import { cn } from "@/utils/cn";
import { countNights, toCalendarDate, toIsoDate } from "@/utils/date";
import { selectRangeDate, type DateRange, type DateRangeField } from "@/utils/date-range";
import { formatDate } from "@/utils/format";

type DateRangePickerProps = {
  /** Tên hai ô ẩn gửi kèm form, như "nhan" và "tra". */
  fromName: string;
  toName: string;
  fromLabel: string;
  toLabel: string;
  defaultValue?: DateRange;
  /** Ngày sớm nhất chọn được, dạng YYYY-MM-DD. */
  minDate?: string | undefined;
  /** Các đêm đã kín (YYYY-MM-DD): làm mờ, gạch ngang, và không cho chọn khoảng chứa chúng. */
  bookedNights?: readonly string[];
  errors?: Partial<Record<DateRangeField, string | undefined>>;
  onChange?: (range: DateRange) => void;
  className?: string;
  /** Hiện thẳng lịch một tháng (trong bảng trượt có sẵn), không có hai ô bấm mở lịch. */
  isInline?: boolean;
  /** Đưa focus vào lịch khi mở. Tắt khi lịch nằm sẵn trong trang, kẻo trang tự cuộn tới lịch. */
  shouldAutoFocus?: boolean;
};

const emptyRange: DateRange = { from: undefined, to: undefined };

/**
 * Chọn khoảng ngày nhận và trả bằng một lịch.
 * Máy tính mở lịch hai tháng ngay dưới ô; điện thoại mở bảng trượt từ dưới lên.
 */
export function DateRangePicker({
  fromName,
  toName,
  fromLabel,
  toLabel,
  defaultValue = emptyRange,
  minDate,
  bookedNights,
  errors = {},
  onChange,
  className,
  isInline = false,
  shouldAutoFocus = true,
}: DateRangePickerProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [range, setRange] = useState<DateRange>(defaultValue);
  const [activeField, setActiveField] = useState<DateRangeField>("from");
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<DateRangeField, HTMLButtonElement | null>>({
    from: null,
    to: null,
  });
  const id = useId();

  const booked = new Set(bookedNights);

  function updateRange(next: DateRange) {
    setRange(next);
    onChange?.(next);
  }

  function handleOpen(field: DateRangeField) {
    setActiveField(field);
    setIsOpen(true);
  }

  function handleDayPick(date: Date) {
    const step = selectRangeDate(range, toIsoDate(date), activeField);
    // Chọn lại ngày nhận có thể làm ngày trả cũ nằm sau một đêm đã kín: bỏ ngày trả.
    const { from, to } = step.range;
    const isStale = from !== undefined && to !== undefined && !isRangeFree(from, to, booked);
    updateRange(isStale ? { from, to: undefined } : step.range);
    setActiveField(step.nextField);
    // Trên điện thoại giữ bảng mở để khách xem lại rồi bấm "Xong".
    if (step.isComplete && !isStale && isDesktop && !isInline) setIsOpen(false);
  }

  function handleClear() {
    updateRange(emptyRange);
    setActiveField("from");
  }

  // Đóng lịch thì trả focus về ô vừa chọn, vì lịch không mở từ một nút trigger cố định.
  function handleCloseAutoFocus(event: Event) {
    event.preventDefault();
    triggerRefs.current[activeField]?.focus();
  }

  const nights = range.from && range.to ? countNights(range.from, range.to) : null;
  const summary =
    range.from && range.to && nights !== null
      ? `${formatDate(range.from)} – ${formatDate(range.to)} · ${nights} đêm`
      : activeField === "to" && range.from
        ? "Chọn ngày trả phòng"
        : "Chọn ngày nhận phòng";

  const calendar = (
    <Calendar
      mode="range"
      locale={vi}
      // Lịch mở trong hộp thoại do khách bấm, nên đưa focus vào ngày đang chọn là đúng.
      // eslint-disable-next-line jsx-a11y/no-autofocus -- focus nằm trong hộp thoại vừa mở.
      autoFocus={shouldAutoFocus}
      numberOfMonths={isDesktop && !isInline ? 2 : 1}
      showOutsideDays={false}
      defaultMonth={toCalendarDate(range.from ?? minDate) ?? new Date()}
      selected={{ from: toCalendarDate(range.from), to: toCalendarDate(range.to) }}
      onSelect={(_, triggerDate) => handleDayPick(triggerDate)}
      disabled={(date) =>
        isDayDisabled({
          day: toIsoDate(date),
          field: activeField,
          from: range.from,
          booked,
          minDate,
        })
      }
      modifiers={{ booked: (date) => booked.has(toIsoDate(date)) }}
      modifiersClassNames={{ booked: "line-through" }}
      className="mx-auto"
    />
  );

  const fields = (
    <div ref={anchorRef} className={cn("col-span-2 grid grid-cols-2 gap-3", className)}>
      {(["from", "to"] as const).map((field) => {
        const value = range[field];
        const error = errors[field];
        const labelId = `${id}-${field}-nhan`;
        const valueId = `${id}-${field}-gia-tri`;
        const errorId = `${id}-${field}-loi`;
        return (
          <Field key={field} data-invalid={error ? true : undefined} className="min-w-0 gap-1.5">
            <FieldLabel id={labelId} htmlFor={`${id}-${field}`}>
              {field === "from" ? fromLabel : toLabel}
            </FieldLabel>
            <Button
              ref={(node) => {
                triggerRefs.current[field] = node;
              }}
              id={`${id}-${field}`}
              type="button"
              variant="outline"
              aria-haspopup="dialog"
              aria-expanded={isOpen && activeField === field}
              aria-labelledby={`${labelId} ${valueId}`}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onClick={() => handleOpen(field)}
              className={cn(
                "h-12 w-full justify-start border-input px-3.5 text-base font-normal text-foreground hover:bg-card",
                isOpen && activeField === field && "border-ring ring-[3px] ring-ring/50",
              )}
            >
              {/* Màn hẹp bỏ icon để đủ chỗ cho cả ngày dd/mm/yyyy. */}
              <CalendarDaysIcon
                aria-hidden="true"
                className="hidden text-muted-foreground min-[400px]:block"
              />
              <span id={valueId} className={cn("truncate", !value && "text-muted-foreground")}>
                {value ? formatDate(value) : "Chọn ngày"}
              </span>
            </Button>
            <input type="hidden" name={field === "from" ? fromName : toName} value={value ?? ""} />
            {error && <FieldError id={errorId}>{error}</FieldError>}
          </Field>
        );
      })}
    </div>
  );

  if (isInline) {
    const errorId = `${id}-loi`;
    const error = errors.from ?? errors.to;
    return (
      <div
        role="group"
        aria-label={`${fromLabel} và ${toLabel}`}
        aria-describedby={error ? errorId : undefined}
        className={cn("flex flex-col gap-2", className)}
      >
        <div className="flex items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm font-semibold">
            {summary}
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
            Xóa ngày
          </Button>
        </div>
        {calendar}
        <input type="hidden" name={fromName} value={range.from ?? ""} />
        <input type="hidden" name={toName} value={range.to ?? ""} />
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </div>
    );
  }

  if (isDesktop) {
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverAnchor asChild>{fields}</PopoverAnchor>
        <PopoverContent
          align="start"
          aria-label="Chọn ngày nhận và trả phòng"
          className="w-auto p-0"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={handleCloseAutoFocus}
          onInteractOutside={(event) => {
            // Bấm sang ô ngày còn lại thì đổi ô đang chọn, không đóng lịch.
            if (event.target instanceof Node && anchorRef.current?.contains(event.target)) {
              event.preventDefault();
            }
          }}
        >
          {calendar}
          <div className="flex items-center justify-between gap-4 border-t px-4 py-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {summary}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              Xóa ngày
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <>
      {fields}
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerContent onCloseAutoFocus={handleCloseAutoFocus}>
          <DrawerHeader>
            <DrawerTitle>Chọn ngày nhận và trả phòng</DrawerTitle>
            <DrawerDescription aria-live="polite">{summary}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto">{calendar}</div>
          <DrawerFooter className="grid grid-cols-2">
            <Button type="button" variant="outline" onClick={handleClear}>
              Xóa ngày
            </Button>
            <Button type="button" onClick={() => setIsOpen(false)}>
              Xong
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
