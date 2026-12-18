"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { paths } from "@/config/paths";
import {
  DEFAULT_GUESTS,
  MAX_GUESTS,
  toRoomSearchQuery,
  validateRoomSearch,
  type RoomSearchErrors,
} from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";
import { todayInVietnam } from "@/utils/date";

const guestOptions = Array.from({ length: MAX_GUESTS }, (_, index) => index + 1);

function readField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Ô tìm phòng theo ngày và số khách, dẫn sang danh sách phòng với bộ lọc trên URL.
 * Khi JavaScript chưa chạy, form vẫn gửi GET tới trang danh sách nhờ action và tên ô.
 */
export function RoomSearchForm({ id, className }: { id?: string; className?: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<RoomSearchErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = validateRoomSearch(
      {
        checkIn: readField(form, "nhan"),
        checkOut: readField(form, "tra"),
        guests: readField(form, "khach"),
      },
      todayInVietnam(),
    );

    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const query = toRoomSearchQuery(result.search);
    router.push(query ? `${paths.rooms}?${query}` : paths.rooms);
  }

  return (
    <form
      id={id}
      role="search"
      aria-label="Tìm phòng trống"
      action={paths.rooms}
      method="get"
      noValidate
      onSubmit={handleSubmit}
      className={cn(
        "grid w-full scroll-mt-24 grid-cols-2 items-start gap-3 rounded-xl bg-card p-4 shadow-lg md:grid-cols-[1fr_1fr_1fr_auto] md:p-4",
        className,
      )}
    >
      <DateField name="nhan" label="Nhận phòng" error={errors.checkIn} />
      <DateField name="tra" label="Trả phòng" error={errors.checkOut} />
      <Field className="col-span-2 gap-1.5 md:col-span-1">
        <FieldLabel htmlFor="tim-khach">Số khách</FieldLabel>
        <NativeSelect id="tim-khach" name="khach" defaultValue={DEFAULT_GUESTS}>
          {guestOptions.map((count) => (
            <NativeSelectOption key={count} value={count}>
              {count} khách
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" size="lg" className="col-span-2 md:col-span-1 md:mt-6.5 md:h-12">
        <SearchIcon aria-hidden="true" className="size-4.5" />
        Tìm phòng trống
      </Button>
    </form>
  );
}

function DateField({
  name,
  label,
  error,
}: {
  name: string;
  label: string;
  error: string | undefined;
}) {
  const inputId = `tim-${name}`;
  const errorId = `${inputId}-loi`;

  return (
    <Field data-invalid={error ? true : undefined} className="min-w-0 gap-1.5">
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Input
        id={inputId}
        name={name}
        type="date"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
