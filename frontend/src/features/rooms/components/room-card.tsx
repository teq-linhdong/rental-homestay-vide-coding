import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";
import type { RoomStay, RoomSummary } from "@/features/rooms/types/room";
import { cn } from "@/utils/cn";
import { formatVnd } from "@/utils/format";

/**
 * Thẻ phòng. Cả thẻ là một liên kết tới chi tiết phòng (lớp phủ của tên phòng).
 * `stay` có khi khách đã chọn ngày: hiện tổng tiền, hoặc báo đã kín.
 */
export function RoomCard({ room, stay = null }: { room: RoomSummary; stay?: RoomStay | null }) {
  const details = [`Tối đa ${room.maxGuests} khách`];
  if (room.areaM2 !== null) details.push(`${room.areaM2} m²`);
  const isBooked = stay?.isAvailable === false;

  return (
    <Card className="group relative h-full gap-0 overflow-hidden py-0 shadow-none transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md">
      <div className={cn("relative aspect-[4/3]", isBooked && "opacity-70")}>
        {room.coverImage ? (
          <Image
            src={room.coverImage.url}
            alt={room.coverImage.alt}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover"
          />
        ) : (
          <ImagePlaceholder
            label="Ảnh phòng"
            className={cn("size-full", isBooked && "bg-muted text-muted-foreground")}
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground">{room.code}</p>
        <h3 className="text-lg leading-snug font-semibold">
          <Link
            href={paths.room(room.slug)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {room.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        {room.amenities.length > 0 && (
          <ul aria-label="Tiện nghi" className="flex flex-wrap gap-2">
            {room.amenities.map((amenity) => (
              <li key={amenity.slug}>
                <Badge variant="secondary">{amenity.label}</Badge>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 border-t pt-3">
          <RoomPrice room={room} stay={stay} />
          {/* Chỉ để nhìn: liên kết thật là tên phòng phủ cả thẻ. */}
          <span
            aria-hidden="true"
            className={cn(
              isBooked
                ? "text-sm font-semibold text-primary-deep underline"
                : buttonVariants({ size: "sm" }),
              "shrink-0",
            )}
          >
            {isBooked ? "Xem lịch" : "Xem phòng"}
          </span>
        </div>
      </div>
    </Card>
  );
}

function RoomPrice({ room, stay }: { room: RoomSummary; stay: RoomStay | null }) {
  if (stay === null) {
    return (
      <p className="text-sm text-muted-foreground">
        Từ{" "}
        <strong className="text-xl font-bold text-foreground">
          {formatVnd(room.nightlyPriceFrom)}
        </strong>{" "}
        / đêm
      </p>
    );
  }
  if (!stay.isAvailable) {
    return <p className="text-sm font-semibold text-destructive">Đã kín trong ngày bạn chọn</p>;
  }
  return (
    <p className="flex flex-col text-sm text-muted-foreground">
      <strong className="text-xl font-bold text-foreground">{formatVnd(stay.totalPrice)}</strong>
      cho {stay.nights} đêm
    </p>
  );
}
