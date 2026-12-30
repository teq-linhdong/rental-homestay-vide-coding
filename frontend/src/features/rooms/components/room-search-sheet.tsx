"use client";

import { SearchIcon } from "lucide-react";
import { useState } from "react";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { RoomSearchForm } from "@/features/rooms/components/room-search-form";
import type { Branch } from "@/features/rooms/types/room";
import {
  DEFAULT_GUESTS,
  describeStay,
  findBranch,
  type RoomListSearch,
} from "@/features/rooms/utils/room-search";

type BranchOption = Pick<Branch, "slug" | "name" | "combos">;

function describeSearch(search: RoomListSearch): string {
  const guests = `${search.guests ?? DEFAULT_GUESTS} khách`;
  const stay = describeStay(search);
  const empty = search.kind === "hour" ? "Chọn ngày và giờ" : "Chọn ngày";
  return `${stay ?? empty} · ${guests}`;
}

/** Điện thoại: ô tìm kiếm thu gọn thành một nút, chạm vào mở bảng trượt chọn ngày và số khách. */
export function RoomSearchSheet({
  search,
  branches,
}: {
  search: RoomListSearch;
  branches: BranchOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const branch = findBranch(branches, search.branch);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="flex min-h-13 w-full items-center gap-3 rounded-xl border bg-card px-4 py-2 text-left shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <SearchIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{describeSearch(search)}</span>
          <span className="truncate text-xs text-muted-foreground">
            {branch ? `Cơ sở ${branch.name}` : "Tất cả cơ sở"} · Chạm để đổi
          </span>
        </span>
      </button>
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerContent>
          <DrawerHeader className="pb-2">
            <DrawerTitle>Tìm phòng trống</DrawerTitle>
            <DrawerDescription className="sr-only">
              Chọn cơ sở, ngày hoặc combo và số khách
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">
            <RoomSearchForm
              layout="sheet"
              branches={branches}
              id="tim-phong-sheet"
              defaultSearch={search}
              onSubmitted={() => setIsOpen(false)}
            />
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
