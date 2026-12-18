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
  toRoomListQuery,
  validateRoomSearch,
  type RoomListSearch,
  type RoomSearchErrors,
} from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";
import { todayInVietnam } from "@/utils/date";

const guestOptions = Array.from({ length: MAX_GUESTS }, (_, index) => index + 1);

/**
 * - `hero`: ô nổi trên ảnh ở trang chủ.
 * - `bar`: thanh ngang đầu trang danh sách trên máy tính.
 * - `sheet`: trong bảng trượt trên điện thoại, lịch hiện sẵn.
 */
type Layout = "hero" | "bar" | "sheet";

type RoomSearchFormProps = {
  id?: string;
  layout?: Layout;
  /** Bộ lọc đang có trên URL; giá, tiện nghi và cách sắp xếp được giữ nguyên khi gửi form. */
  defaultSearch?: RoomListSearch;
  onSubmitted?: () => void;
  className?: string;
};

function readField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/** Ô tìm phòng theo ngày và số khách, dẫn sang danh sách phòng với bộ lọc trên URL. */
export function RoomSearchForm({
  id,
  layout = "hero",
  defaultSearch,
  onSubmitted,
  className,
}: RoomSearchFormProps) {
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
    const query = toRoomListQuery({
      ...result.search,
      price: defaultSearch?.price,
      amenities: defaultSearch?.amenities ?? [],
      sort: defaultSearch?.sort,
    });
    router.push(query ? `${paths.rooms}?${query}` : paths.rooms);
    onSubmitted?.();
  }

  const guests = (
    <Field className={cn("gap-1.5", layout === "hero" && "col-span-2 md:col-span-1")}>
      <FieldLabel htmlFor={`${id ?? layout}-khach`}>Số khách</FieldLabel>
      <Select name="khach" defaultValue={String(defaultSearch?.guests ?? DEFAULT_GUESTS)}>
        <SelectTrigger id={`${id ?? layout}-khach`}>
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
  );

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
        "grid w-full items-start gap-3",
        layout === "hero" &&
          "scroll-mt-24 grid-cols-2 rounded-xl bg-card p-4 shadow-lg md:grid-cols-[1fr_1fr_1fr_auto]",
        layout === "bar" && "grid-cols-[1fr_1fr_0.8fr_auto]",
        layout === "sheet" && "grid-cols-2",
        className,
      )}
    >
      <DateRangePicker
        fromName="nhan"
        toName="tra"
        fromLabel="Nhận phòng"
        toLabel="Trả phòng"
        minDate={today}
        defaultValue={{ from: defaultSearch?.checkIn, to: defaultSearch?.checkOut }}
        errors={{ from: errors.checkIn, to: errors.checkOut }}
        onChange={() => setErrors({})}
        isInline={layout === "sheet"}
        className={layout === "sheet" ? "col-span-2" : "md:col-span-2"}
      />
      {guests}
      <Button
        type="submit"
        size="lg"
        className={cn(
          layout === "hero" && "col-span-2 md:col-span-1 md:mt-6.5 md:h-12",
          layout === "bar" && "mt-6.5 h-12",
          layout === "sheet" && "col-span-2 mt-2",
        )}
      >
        <SearchIcon aria-hidden="true" className="size-4.5" />
        {layout === "hero" ? "Tìm phòng trống" : layout === "bar" ? "Tìm phòng" : "Xem phòng"}
      </Button>
    </form>
  );
}
