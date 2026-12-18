"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { DateRangePicker } from "@/components/forms/date-range-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
 * Ô ngày và số khách gửi giá trị qua ô ẩn, nên form vẫn có action và method GET làm dự phòng.
 */
export function RoomSearchForm({ id, className }: { id?: string; className?: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<RoomSearchErrors>({});
  // Tính khi render: ngày sớm nhất chọn được trên lịch, theo giờ Việt Nam.
  const today = todayInVietnam();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = validateRoomSearch(
      {
        checkIn: readField(form, "nhan"),
        checkOut: readField(form, "tra"),
        guests: readField(form, "khach"),
      },
      today,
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
      <DateRangePicker
        fromName="nhan"
        toName="tra"
        fromLabel="Nhận phòng"
        toLabel="Trả phòng"
        minDate={today}
        errors={{ from: errors.checkIn, to: errors.checkOut }}
        onChange={() => setErrors({})}
        className="md:col-span-2"
      />
      <Field className="col-span-2 gap-1.5 md:col-span-1">
        <FieldLabel htmlFor="tim-khach">Số khách</FieldLabel>
        <Select name="khach" defaultValue={String(DEFAULT_GUESTS)}>
          <SelectTrigger id="tim-khach">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {guestOptions.map((count) => (
              <SelectItem key={count} value={String(count)}>
                {count} khách
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" size="lg" className="col-span-2 md:col-span-1 md:mt-6.5 md:h-12">
        <SearchIcon aria-hidden="true" className="size-4.5" />
        Tìm phòng trống
      </Button>
    </form>
  );
}
