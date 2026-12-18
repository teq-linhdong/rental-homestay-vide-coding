import { MapPinIcon } from "lucide-react";

import type { Branch } from "@/features/rooms/types/room";
import type { RoomListSearch } from "@/features/rooms/utils/room-search";
import { formatDate } from "@/utils/format";

function describeTitle(search: RoomListSearch, branch: Branch | undefined): string {
  const short = (value: string) => formatDate(value).slice(0, 5);
  const dates =
    search.checkIn && search.checkOut
      ? `${short(search.checkIn)} – ${short(search.checkOut)}`
      : undefined;
  if (branch && dates) return `Phòng trống tại ${branch.name}, ${dates}`;
  if (branch) return `Phòng tại cơ sở ${branch.name}`;
  if (dates) return `Phòng trống ${dates}`;
  return "Tất cả phòng";
}

/** Tiêu đề danh sách phòng; khi đã chọn cơ sở thì kèm địa chỉ cơ sở. */
export function RoomListTitle({
  search,
  branch,
}: {
  search: RoomListSearch;
  branch: Branch | undefined;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
        {describeTitle(search, branch)}
      </h1>
      {branch && (
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
          {branch.address}
        </p>
      )}
    </div>
  );
}
