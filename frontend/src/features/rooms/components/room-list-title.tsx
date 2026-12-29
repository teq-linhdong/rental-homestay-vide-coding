import { MapPinIcon } from "lucide-react";

import type { Branch } from "@/features/rooms/types/room";
import { describeStay, type RoomListSearch } from "@/features/rooms/utils/room-search";

function describeTitle(search: RoomListSearch, branch: Branch | undefined): string {
  // Tiêu đề đã có dấu phẩy sau tên cơ sở nên ngày và giờ cũng tách bằng dấu phẩy.
  const dates = describeStay(search)?.replace(" · ", ", ");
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
