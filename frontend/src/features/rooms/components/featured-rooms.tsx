import Link from "next/link";

import { paths } from "@/config/paths";
import { getFeaturedRooms } from "@/features/rooms/api/get-featured-rooms";
import { RoomCard } from "@/features/rooms/components/room-card";

/** Lỗi khi lấy dữ liệu được error.tsx gần nhất xử lý. */
export async function FeaturedRooms() {
  const rooms = await getFeaturedRooms();

  if (rooms.length === 0) {
    return <p className="text-muted-foreground">Hiện chưa có phòng nào để giới thiệu.</p>;
  }

  return (
    <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
      {rooms.map((room) => (
        <li key={room.slug}>
          {/* Trang chủ giới thiệu giá combo giờ ngắn nhất theo bản vẽ. */}
          <RoomCard room={room} kind="hour" />
        </li>
      ))}
    </ul>
  );
}

export function FeaturedRoomsSkeleton() {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-3 md:gap-6">
      <span className="sr-only">Đang tải phòng nổi bật</span>
      {[0, 1, 2].map((key) => (
        <div key={key} aria-hidden="true" className="h-96 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

export function FeaturedRoomsHeader({ headingId }: { headingId: string }) {
  return (
    <div className="flex w-full items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-2xl font-bold tracking-tight md:text-3xl">
          Phòng nổi bật
        </h2>
        <p className="hidden text-muted-foreground md:block">
          Phòng riêng sạch sẽ, đủ tiện nghi cho chuyến đi ngắn ngày.
        </p>
      </div>
      <Link
        href={paths.rooms}
        className="inline-flex min-h-11 shrink-0 items-center rounded-md font-semibold text-primary-deep underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Xem tất cả<span className="hidden md:inline">&nbsp;phòng</span>
        <span aria-hidden="true">&nbsp;→</span>
      </Link>
    </div>
  );
}
