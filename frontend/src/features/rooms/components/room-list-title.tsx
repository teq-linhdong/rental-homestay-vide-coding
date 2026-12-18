import type { RoomListSearch } from "@/features/rooms/utils/room-search";
import { formatDate } from "@/utils/format";

export function RoomListTitle({ search }: { search: RoomListSearch }) {
  const short = (value: string) => formatDate(value).slice(0, 5);
  return (
    <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
      {search.checkIn && search.checkOut
        ? `Phòng trống ${short(search.checkIn)} – ${short(search.checkOut)}`
        : "Tất cả phòng"}
    </h1>
  );
}
