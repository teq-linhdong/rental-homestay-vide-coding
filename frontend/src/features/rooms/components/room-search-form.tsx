"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { DatePicker } from "@/components/forms/date-picker";
import { DateRangePicker } from "@/components/forms/date-range-picker";
import { StayKindToggle } from "@/components/forms/stay-kind-toggle";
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
import { HourlySlotFields } from "@/features/rooms/components/hourly-slot-fields";
import {
  DEFAULT_GUESTS,
  DEFAULT_HOURLY_WINDOW,
  DEFAULT_START_HOUR,
  MAX_GUESTS,
  toRoomListQuery,
  validateRoomSearch,
  type RoomListSearch,
  type RoomSearchErrors,
} from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";
import {
  COMBO_CHOICES,
  COMBO_HOURS,
  COMBO_LABELS,
  comboWindow,
  type ComboChoice,
} from "@/utils/combo";
import { hourInVietnam, todayInVietnam } from "@/utils/date";

const guestOptions = Array.from({ length: MAX_GUESTS }, (_, index) => index + 1);
const stayKindOptions = [
  { value: "day", label: "Theo ngày" },
  { value: "combo", label: "Combo" },
] as const;

/** Giá trị của lựa chọn "Tất cả cơ sở"; không ghi lên URL. */
const ALL_BRANCHES = "tat-ca";

/**
 * - `hero`: ô nổi trên ảnh ở trang chủ.
 * - `bar`: thanh ngang đầu trang danh sách trên máy tính.
 * - `sheet`: trong bảng trượt trên điện thoại, lịch hiện sẵn.
 */
type Layout = "hero" | "bar" | "sheet";

type BranchOption = { slug: string; name: string; combos: readonly ComboChoice[] };

type RoomSearchFormProps = {
  id?: string;
  branches: BranchOption[];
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

/** Ô tìm phòng theo cơ sở, ngày và số khách, dẫn sang danh sách phòng với bộ lọc trên URL. */
export function RoomSearchForm({
  id,
  branches,
  layout = "hero",
  defaultSearch,
  onSubmitted,
  className,
}: RoomSearchFormProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<RoomSearchErrors>({});
  // Tính khi render: ngày sớm nhất chọn được trên lịch, theo giờ Việt Nam.
  const today = todayInVietnam();
  const [isCombo, setIsCombo] = useState((defaultSearch?.kind ?? "night") !== "night");
  const [branch, setBranch] = useState(
    defaultSearch?.branch && branches.some((item) => item.slug === defaultSearch.branch)
      ? defaultSearch.branch
      : ALL_BRANCHES,
  );
  const [wantedCombo, setCombo] = useState<ComboChoice>(
    defaultSearch?.kind === "overnight" ? "overnight" : (defaultSearch?.combo ?? "2h"),
  );
  const [date, setDate] = useState(defaultSearch?.hourly?.date ?? defaultSearch?.overnightDate);
  const [startHour, setStartHour] = useState(
    defaultSearch?.hourly?.startHour ?? DEFAULT_START_HOUR,
  );
  // Chỉ liệt kê gói mà cơ sở đang chọn có bán.
  const offered = new Set(
    branches
      .filter((item) => branch === ALL_BRANCHES || item.slug === branch)
      .flatMap((item) => item.combos),
  );
  // Giữ gói đang có trên URL để ô tìm khớp với kết quả, kể cả khi cơ sở không bán gói đó.
  const listed = COMBO_CHOICES.filter(
    (choice) => offered.has(choice) || choice === defaultSearch?.combo,
  );
  const comboChoices = listed.length > 0 ? listed : COMBO_CHOICES;
  const combo = comboChoices.includes(wantedCombo) ? wantedCombo : (comboChoices[0] ?? "2h");
  // Hôm nay chỉ chọn được giờ sau giờ hiện tại.
  const earliestHour = date === today ? hourInVietnam() + 1 : undefined;
  const isOvernight = combo === "overnight";
  // Giữ giờ thêm khách đã có trên URL khi không đổi combo.
  const extraHours =
    !isOvernight && defaultSearch?.combo === combo && defaultSearch.hourly
      ? Math.max(0, defaultSearch.hourly.hours - COMBO_HOURS[combo])
      : 0;
  const hours = isOvernight ? 0 : COMBO_HOURS[combo] + extraHours;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const branch = readField(form, "co-so");
    const result = validateRoomSearch(
      {
        branch: branch === ALL_BRANCHES ? "" : branch,
        kind: !isCombo ? "night" : isOvernight ? "overnight" : "hour",
        ...(!isOvernight && { combo, hours: String(hours) }),
        date: readField(form, "ngay"),
        startHour: readField(form, "tu"),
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
      roomTypes: defaultSearch?.roomTypes ?? [],
      amenities: defaultSearch?.amenities ?? [],
      sort: defaultSearch?.sort,
    });
    router.push(query ? `${paths.rooms}?${query}` : paths.rooms);
    onSubmitted?.();
  }

  const branchField = (
    <Field
      className={cn(
        "gap-1.5",
        layout !== "bar" && "col-span-2",
        layout === "hero" && "lg:col-span-1",
      )}
    >
      <FieldLabel htmlFor={`${id ?? layout}-co-so`}>Cơ sở</FieldLabel>
      <Select name="co-so" value={branch} onValueChange={setBranch}>
        <SelectTrigger id={`${id ?? layout}-co-so`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_BRANCHES}>Tất cả cơ sở</SelectItem>
          {branches.map((item) => (
            <SelectItem key={item.slug} value={item.slug}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );

  const stayFields = isCombo ? (
    <div
      className={cn(
        "col-span-2 grid grid-cols-2 items-start gap-3",
        layout !== "sheet" && !isOvernight && "md:grid-cols-[1.2fr_1.2fr_0.8fr]",
      )}
    >
      <Field
        className={cn(
          "min-w-0 gap-1.5",
          (layout === "sheet" || !isOvernight) && "col-span-2",
          layout !== "sheet" && !isOvernight && "md:col-span-1",
        )}
      >
        <FieldLabel htmlFor={`${id ?? layout}-combo`}>Combo</FieldLabel>
        <Select
          value={combo}
          onValueChange={(next) => {
            setCombo(comboChoices.find((choice) => choice === next) ?? "2h");
            setErrors({});
          }}
        >
          <SelectTrigger id={`${id ?? layout}-combo`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {comboChoices.map((choice) => (
              <SelectItem key={choice} value={choice}>
                {COMBO_LABELS[choice]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <DatePicker
        label={isOvernight ? "Ngày nhận" : "Ngày"}
        name="ngay"
        value={date}
        onChange={setDate}
        minDate={today}
        error={errors.date}
        isInline={layout === "sheet"}
        className={cn(layout === "sheet" && "col-span-2")}
      />
      {!isOvernight && (
        <HourlySlotFields
          isHoursHidden
          idPrefix={`${id ?? layout}-gio`}
          window={comboWindow(DEFAULT_HOURLY_WINDOW, combo)}
          date={date}
          earliestHour={earliestHour}
          value={{ startHour, hours }}
          onChange={(value) => setStartHour(value.startHour)}
          startName="tu"
          className="min-w-0 gap-1.5"
        />
      )}
      {errors.slot && (
        <p role="alert" className="col-span-full text-sm text-destructive">
          {errors.slot}
        </p>
      )}
    </div>
  ) : (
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
      className="col-span-2"
    />
  );

  const guests = (
    <Field className={cn("gap-1.5", layout === "hero" && "col-span-2 lg:col-span-1")}>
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
          "scroll-mt-24 grid-cols-2 rounded-xl bg-card p-4 shadow-lg md:grid-cols-4 lg:grid-cols-[1.2fr_1fr_1fr_0.8fr_auto]",
        // Combo theo giờ có ba ô (combo, ngày, giờ nhận) nên phần thời gian rộng hơn.
        layout === "hero" && isCombo && !isOvernight && "lg:grid-cols-[1fr_1.3fr_1.3fr_0.8fr_auto]",
        layout === "bar" && "grid-cols-[1.1fr_1fr_1fr_0.8fr_auto]",
        layout === "sheet" && "grid-cols-2",
        className,
      )}
    >
      <StayKindToggle
        label="Kiểu đặt"
        value={isCombo ? "combo" : "day"}
        options={stayKindOptions}
        onChange={(next) => {
          setIsCombo(next === "combo");
          setErrors({});
        }}
        className="col-span-full w-full sm:w-fit"
      />
      {isCombo && <input type="hidden" name="kieu" value={isOvernight ? "qua-dem" : "gio"} />}
      {isCombo && !isOvernight && (
        <>
          <input type="hidden" name="combo" value={combo} />
          <input type="hidden" name="so-gio" value={hours} />
        </>
      )}
      {branchField}
      {stayFields}
      {guests}
      <Button
        type="submit"
        size="lg"
        className={cn(
          layout === "hero" && "col-span-2 md:mt-6.5 md:h-12 lg:col-span-1",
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
