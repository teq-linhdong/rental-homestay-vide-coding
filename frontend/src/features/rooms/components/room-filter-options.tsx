"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Amenity } from "@/features/rooms/types/room";
import {
  PRICE_RANGES,
  SORT_OPTIONS,
  type PriceRange,
  type RoomSort,
} from "@/features/rooms/utils/room-search";
import { ROOM_TYPE_LABELS, ROOM_TYPES, type RoomType } from "@/utils/room-type";

/** Giá trị của lựa chọn "Mọi mức giá"; không ghi lên URL. */
const ALL_PRICES = "tat-ca";

const optionClassName =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 font-normal hover:bg-muted";

function toPriceRange(value: string): PriceRange | undefined {
  return PRICE_RANGES.find((range) => range.value === value)?.value;
}

export function PriceOptions({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: PriceRange | undefined;
  onChange: (value: PriceRange | undefined) => void;
}) {
  const options = [{ value: ALL_PRICES, label: "Mọi mức giá" }, ...PRICE_RANGES];
  return (
    <RadioGroup
      aria-label="Giá mỗi đêm"
      value={value ?? ALL_PRICES}
      onValueChange={(next) => onChange(toPriceRange(next))}
      className="gap-0"
    >
      {options.map((option) => (
        <Label
          key={option.value}
          htmlFor={`${idPrefix}-${option.value}`}
          className={optionClassName}
        >
          <RadioGroupItem id={`${idPrefix}-${option.value}`} value={option.value} />
          {option.label}
        </Label>
      ))}
    </RadioGroup>
  );
}

export function RoomTypeOptions({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: RoomType[];
  onChange: (value: RoomType[]) => void;
}) {
  function handleToggle(type: RoomType, isChecked: boolean) {
    // Dựng lại theo thứ tự của danh sách loại để URL không phụ thuộc thứ tự bấm.
    onChange(ROOM_TYPES.filter((item) => (item === type ? isChecked : value.includes(item))));
  }

  return (
    <div role="group" aria-label="Loại phòng" className="flex flex-col">
      {ROOM_TYPES.map((type) => (
        <Label key={type} htmlFor={`${idPrefix}-${type}`} className={optionClassName}>
          <Checkbox
            id={`${idPrefix}-${type}`}
            checked={value.includes(type)}
            onCheckedChange={(state) => handleToggle(type, state === true)}
          />
          {ROOM_TYPE_LABELS[type]}
        </Label>
      ))}
    </div>
  );
}

export function AmenityOptions({
  idPrefix,
  amenities,
  value,
  onChange,
}: {
  idPrefix: string;
  amenities: Amenity[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  function handleToggle(slug: string, isChecked: boolean) {
    onChange(isChecked ? [...value, slug] : value.filter((item) => item !== slug));
  }

  return (
    <div role="group" aria-label="Tiện nghi" className="flex flex-col">
      {amenities.map((amenity) => (
        <Label
          key={amenity.slug}
          htmlFor={`${idPrefix}-${amenity.slug}`}
          className={optionClassName}
        >
          <Checkbox
            id={`${idPrefix}-${amenity.slug}`}
            checked={value.includes(amenity.slug)}
            onCheckedChange={(state) => handleToggle(amenity.slug, state === true)}
          />
          {amenity.label}
        </Label>
      ))}
    </div>
  );
}

export function SortOptions({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: RoomSort;
  onChange: (value: RoomSort) => void;
}) {
  function handleChange(next: string) {
    const option = SORT_OPTIONS.find((item) => item.value === next);
    if (option) onChange(option.value);
  }

  return (
    <RadioGroup aria-label="Sắp xếp" value={value} onValueChange={handleChange} className="gap-0">
      {SORT_OPTIONS.map((option) => (
        <Label
          key={option.value}
          htmlFor={`${idPrefix}-${option.value}`}
          className={optionClassName}
        >
          <RadioGroupItem id={`${idPrefix}-${option.value}`} value={option.value} />
          {option.label}
        </Label>
      ))}
    </RadioGroup>
  );
}
