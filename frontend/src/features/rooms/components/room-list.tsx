import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { paths } from "@/config/paths";
import { getRooms } from "@/features/rooms/api/get-rooms";
import { RoomCard } from "@/features/rooms/components/room-card";
import type { RoomListItem } from "@/features/rooms/types/room";
import {
  DEFAULT_GUESTS,
  describeStay,
  type RoomListSearch,
} from "@/features/rooms/utils/room-search";
import { countNights } from "@/utils/date";

/** Danh sách phòng theo bộ lọc. Lỗi khi lấy dữ liệu được error.tsx của trang xử lý. */
export async function RoomList({ search }: { search: RoomListSearch }) {
  const rooms = await getRooms(search);
  const hasDates = describeStay(search) !== undefined;
  const availableCount = hasDates
    ? rooms.filter((room) => room.stay?.isAvailable === true).length
    : rooms.length;

  if (availableCount === 0) {
    return <RoomListEmpty search={search} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-muted-foreground">
        {describeResult(search, availableCount)}
      </p>
      <ul className="flex flex-col gap-4 md:gap-5">
        {sortForDisplay(rooms).map((room) => (
          <li key={room.slug}>
            <RoomCard
              room={room}
              stay={room.stay}
              kind={search.kind ?? "night"}
              orientation="horizontal"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Phòng đã kín xếp cuối để khách thấy phòng còn trống trước. Thứ tự còn lại giữ như API trả. */
function sortForDisplay(rooms: RoomListItem[]): RoomListItem[] {
  return [...rooms].sort(
    (a, b) => Number(a.stay?.isAvailable === false) - Number(b.stay?.isAvailable === false),
  );
}

function describeResult(search: RoomListSearch, count: number): string {
  const parts: string[] = [];
  if (search.kind === "hour") {
    if (search.hourly) parts.push(`${search.hourly.hours} giờ`);
  } else if (search.checkIn && search.checkOut) {
    parts.push(`${countNights(search.checkIn, search.checkOut)} đêm`);
  }
  parts.push(`${search.guests ?? DEFAULT_GUESTS} khách`);
  parts.push(`${count} phòng ${describeStay(search) ? "còn trống" : "phù hợp"}`);
  return parts.join(" · ");
}

export function RoomListEmpty({ search }: { search: RoomListSearch }) {
  // Chỉ dùng slug để biết có lọc cơ sở hay không; tên cơ sở đã hiện ở tiêu đề.
  const place = search.branch ? " ở cơ sở này" : "";
  const when = describeStay(search);
  const range = when ? ` vào ${when}` : "";

  return (
    <Card role="status" className="gap-3 p-6 shadow-none">
      <h2 className="text-lg font-semibold">Không còn phòng trống</h2>
      <p className="text-muted-foreground">
        Không có phòng phù hợp{place}
        {range} cho {search.guests ?? DEFAULT_GUESTS} khách. Thử đổi ngày, chọn cơ sở khác hoặc bỏ
        bớt bộ lọc.
      </p>
      <Link
        href={paths.rooms}
        className={buttonVariants({ variant: "outline", className: "w-fit" })}
      >
        Xóa bộ lọc
      </Link>
    </Card>
  );
}

export function RoomListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Đang tải danh sách phòng</span>
      <div aria-hidden="true" className="h-6 w-56 animate-pulse rounded-md bg-muted" />
      <div aria-hidden="true" className="flex flex-col gap-4 md:gap-5">
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className="overflow-hidden rounded-xl border bg-card md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[280px_1fr]"
          >
            <div className="aspect-[4/3] animate-pulse bg-muted md:m-3 md:aspect-auto md:min-h-48 md:rounded-lg" />
            <div className="flex flex-col gap-3 p-4 md:py-5">
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
