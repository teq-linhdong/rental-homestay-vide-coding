"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
      <div className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
        <Label htmlFor="tim-khach">Số khách</Label>
        <Select id="tim-khach" name="khach" defaultValue={DEFAULT_GUESTS}>
          {guestOptions.map((count) => (
            <option key={count} value={count}>
              {count} khách
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" size="lg" className="col-span-2 md:col-span-1 md:mt-6.5 md:h-12">
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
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
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={inputId}>{label}</Label>
      <Input
        id={inputId}
        name={name}
        type="date"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
