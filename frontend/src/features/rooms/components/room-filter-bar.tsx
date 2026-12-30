"use client";

import {
  ArrowUpDownIcon,
  BanknoteIcon,
  BedDoubleIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  AmenityOptions,
  PriceOptions,
  RoomTypeOptions,
  SortOptions,
} from "@/features/rooms/components/room-filter-options";
import { useRoomListNavigation } from "@/features/rooms/hooks/use-room-list-navigation";
import type { Amenity } from "@/features/rooms/types/room";
import { DEFAULT_SORT, type RoomListSearch } from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";

type Panel = "loai" | "tien-nghi" | "gia" | "xep";

/**
 * Điện thoại và máy tính bảng: hàng nút Loại, Tiện nghi, Giá, Sắp xếp; mỗi nút mở một bảng trượt.
 * Lựa chọn trong bảng chỉ áp dụng khi bấm "Áp dụng", để URL không đổi liên tục khi đang chọn.
 */
export function RoomFilterBar({
  amenities,
  search,
}: {
  amenities: Amenity[];
  search: RoomListSearch;
}) {
  const { navigate } = useRoomListNavigation();
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  // Bản nháp của bảng đang mở; tạo lại từ URL mỗi lần mở bảng.
  const [draft, setDraft] = useState(search);

  function handleOpen(panel: Panel) {
    setDraft(search);
    setOpenPanel(panel);
  }

  function handleApply() {
    navigate(draft);
    setOpenPanel(null);
  }

  const panels: Record<Panel, { title: string; description: string; content: ReactNode }> = {
    loai: {
      title: "Loại phòng",
      description: "Chọn một hoặc nhiều loại phòng",
      content: (
        <RoomTypeOptions
          idPrefix="bang-loai"
          value={draft.roomTypes}
          onChange={(roomTypes) => setDraft({ ...draft, roomTypes })}
        />
      ),
    },
    "tien-nghi": {
      title: "Tiện nghi",
      description: "Chọn một hoặc nhiều tiện nghi phòng cần có",
      content: (
        <AmenityOptions
          idPrefix="bang-tien-nghi"
          amenities={amenities}
          value={draft.amenities}
          onChange={(selected) => setDraft({ ...draft, amenities: selected })}
        />
      ),
    },
    gia: {
      title: "Giá mỗi đêm",
      description: "Chọn khoảng giá cho một đêm",
      content: (
        <PriceOptions
          idPrefix="bang-gia"
          value={draft.price}
          onChange={(price) => setDraft({ ...draft, price })}
        />
      ),
    },
    xep: {
      title: "Sắp xếp",
      description: "Chọn thứ tự hiển thị phòng",
      content: (
        <SortOptions
          idPrefix="bang-xep"
          value={draft.sort}
          onChange={(sort) => setDraft({ ...draft, sort })}
        />
      ),
    },
  };
  // Bộ lọc giá là giá một đêm, ẩn khi tìm theo combo.
  const isDaySearch = (search.kind ?? "night") === "night";
  const current = openPanel ? panels[openPanel] : null;

  return (
    <>
      <div
        className={cn(
          "grid divide-x rounded-xl border bg-card",
          // Bốn nút: cột rộng theo chữ vì chia đều thì "Tiện nghi" kèm số bị tràn; màn hẹp bỏ icon.
          isDaySearch ? "grid-cols-[repeat(4,auto)] max-[479px]:[&_svg]:hidden" : "grid-cols-3",
        )}
      >
        <FilterButton
          icon={BedDoubleIcon}
          label="Loại"
          hiddenLabel="phòng"
          count={search.roomTypes.length}
          onClick={() => handleOpen("loai")}
        />
        <FilterButton
          icon={SparklesIcon}
          label="Tiện nghi"
          count={search.amenities.length}
          onClick={() => handleOpen("tien-nghi")}
        />
        {isDaySearch && (
          <FilterButton
            icon={BanknoteIcon}
            label="Giá"
            count={search.price ? 1 : 0}
            onClick={() => handleOpen("gia")}
          />
        )}
        <FilterButton
          icon={ArrowUpDownIcon}
          label="Sắp xếp"
          count={search.sort === DEFAULT_SORT ? 0 : 1}
          onClick={() => handleOpen("xep")}
        />
      </div>
      <Drawer open={current !== null} onOpenChange={(isOpen) => !isOpen && setOpenPanel(null)}>
        <DrawerContent>
          {current && (
            <>
              <DrawerHeader className="pb-2">
                <DrawerTitle>{current.title}</DrawerTitle>
                <DrawerDescription className="sr-only">{current.description}</DrawerDescription>
              </DrawerHeader>
              <div className="overflow-y-auto px-4">{current.content}</div>
              <DrawerFooter>
                <Button size="lg" onClick={handleApply}>
                  Áp dụng
                </Button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}

function FilterButton({
  icon: Icon,
  label,
  hiddenLabel,
  count,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  /** Phần tên chỉ dành cho trình đọc màn hình, khi nhãn hiển thị phải viết tắt. */
  hiddenLabel?: string;
  count: number;
  onClick: () => void;
}) {
  const isActive = count > 0;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-1 px-0.5 text-sm font-medium whitespace-nowrap first:rounded-l-xl last:rounded-r-xl hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        isActive && "text-primary-deep",
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 max-[399px]:hidden" />
      {label}
      {/* Dấu cách nằm ngoài phần ẩn để tên đọc lên là "Loại phòng", không dính chữ. */}
      {hiddenLabel && " "}
      {hiddenLabel && <span className="sr-only">{hiddenLabel}</span>}
      {isActive && (
        <span className="rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
          <span className="sr-only">, đang chọn </span>
          {count}
        </span>
      )}
    </button>
  );
}
