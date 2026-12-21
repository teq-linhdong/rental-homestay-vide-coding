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
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/utils/cn";
import { toCalendarDate, toIsoDate } from "@/utils/date";
import { formatDate } from "@/utils/format";

type DatePickerProps = {
  label: string;
  /** Tên ô ẩn gửi kèm form, như "ngay". */
  name?: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** Ngày sớm nhất chọn được, dạng YYYY-MM-DD. */
  minDate?: string | undefined;
  /** Ngày bị khóa thêm (như ngày đã kín), YYYY-MM-DD. */
  isDayBlocked?: (day: string) => boolean;
  error?: string | undefined;
  className?: string;
  /** Hiện thẳng lịch một tháng, không có ô bấm mở lịch. */
  isInline?: boolean;
  shouldAutoFocus?: boolean;
};

/** Chọn một ngày bằng lịch. Máy tính mở lịch ngay dưới ô; điện thoại mở bảng trượt từ dưới lên. */
export function DatePicker({
  label,
  name,
  value,
  onChange,
  minDate,
  isDayBlocked,
  error,
  className,
  isInline = false,
  shouldAutoFocus = true,
}: DatePickerProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const errorId = `${id}-loi`;

  function handlePick(date: Date | undefined) {
    onChange(date === undefined ? undefined : toIsoDate(date));
    setIsOpen(false);
  }

  const calendar = (
    <Calendar
      mode="single"
      locale={vi}
      // eslint-disable-next-line jsx-a11y/no-autofocus -- focus nằm trong hộp thoại vừa mở.
      autoFocus={shouldAutoFocus}
      showOutsideDays={false}
      defaultMonth={toCalendarDate(value ?? minDate) ?? new Date()}
      selected={toCalendarDate(value)}
      onSelect={handlePick}
      disabled={(date) => {
        const day = toIsoDate(date);
        return (minDate !== undefined && day < minDate) || isDayBlocked?.(day) === true;
      }}
      modifiers={{ blocked: (date) => isDayBlocked?.(toIsoDate(date)) === true }}
      modifiersClassNames={{ blocked: "line-through" }}
      className="mx-auto"
    />
  );

  if (isInline) {
    return (
      <div role="group" aria-label={label} className={cn("flex flex-col gap-2", className)}>
        <p aria-live="polite" className="text-sm font-semibold">
          {value ? formatDate(value) : "Chọn ngày"}
        </p>
        {calendar}
        {name && <input type="hidden" name={name} value={value ?? ""} />}
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </div>
    );
  }

  const trigger = (
    <Field data-invalid={error ? true : undefined} className={cn("min-w-0 gap-1.5", className)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Button
        ref={triggerRef}
        id={id}
        type="button"
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onClick={() => setIsOpen(true)}
        className={cn(
          "h-12 w-full justify-start border-input px-3.5 text-base font-normal text-foreground hover:bg-card",
          isOpen && "border-ring ring-[3px] ring-ring/50",
        )}
      >
        <CalendarDaysIcon
          aria-hidden="true"
          className="hidden text-muted-foreground min-[400px]:block"
        />
        <span className={cn("truncate", !value && "text-muted-foreground")}>
          {value ? formatDate(value) : "Chọn ngày"}
        </span>
      </Button>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );

  if (isDesktop) {
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverAnchor asChild>{trigger}</PopoverAnchor>
        <PopoverContent
          align="start"
          aria-label={label}
          className="w-auto p-0"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          {calendar}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <>
      {trigger}
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{label}</DrawerTitle>
            <DrawerDescription className="sr-only">Chọn một ngày trên lịch</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto pb-6">{calendar}</div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
