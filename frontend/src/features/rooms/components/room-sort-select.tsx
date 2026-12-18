"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRoomListNavigation } from "@/features/rooms/hooks/use-room-list-navigation";
import { SORT_OPTIONS, type RoomListSearch } from "@/features/rooms/utils/room-search";

export function RoomSortSelect({ search }: { search: RoomListSearch }) {
  const { navigate } = useRoomListNavigation();

  function handleChange(value: string) {
    const option = SORT_OPTIONS.find((item) => item.value === value);
    if (option) navigate({ ...search, sort: option.value });
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="sap-xep" className="font-normal text-muted-foreground">
        Sắp xếp
      </Label>
      <Select value={search.sort} onValueChange={handleChange}>
        <SelectTrigger id="sap-xep" className="h-11 w-auto min-w-40 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
