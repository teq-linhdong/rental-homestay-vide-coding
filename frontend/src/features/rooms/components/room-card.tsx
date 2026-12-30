import {
  ArrowRightIcon,
  CalendarXIcon,
  CircleCheckIcon,
  MapPinIcon,
  MaximizeIcon,
  UsersIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";
import type { RoomStay, RoomSummary } from "@/features/rooms/types/room";
import type { StayKind } from "@/features/rooms/utils/room-search";
import { cn } from "@/utils/cn";
import { formatVnd } from "@/utils/format";
import { ROOM_TYPE_LABELS } from "@/utils/room-type";

type RoomCardProps = {
  room: RoomSummary;
  /** Có khi khách đã chọn ngày: hiện tổng tiền và nhãn còn phòng, hoặc báo đã kín. */
  stay?: RoomStay | null;
  /** Kiểu thuê đang xem; quyết định giá "từ" khi chưa chọn ngày. Mặc định theo đêm. */
  kind?: StayKind;
  /** `horizontal`: ảnh bên trái từ màn hình md, dùng cho danh sách phòng. */
  orientation?: "vertical" | "horizontal";
};

/** Thẻ phòng. Cả thẻ là một liên kết tới chi tiết phòng (lớp phủ của tên phòng). */
export function RoomCard({
  room,
  stay = null,
  kind = "night",
  orientation = "vertical",
}: RoomCardProps) {
  const isHorizontal = orientation === "horizontal";
  const isBooked = stay?.isAvailable === false;

  return (
    <Card
      className={cn(
        "group relative h-full gap-0 overflow-hidden py-0 shadow-none transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md",
        isHorizontal &&
          "md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[280px_1fr]",
      )}
    >
      <div
        className={cn(
          "relative aspect-[4/3]",
          isHorizontal && "md:m-3 md:aspect-auto md:min-h-48 md:overflow-hidden md:rounded-lg",
          isBooked && "opacity-70 grayscale",
        )}
      >
        {room.coverImage ? (
          <Image
            src={room.coverImage.url}
            alt={room.coverImage.alt}
            fill
            sizes={
              isHorizontal ? "(min-width: 768px) 280px, 100vw" : "(min-width: 768px) 33vw, 100vw"
            }
            className="object-cover"
          />
        ) : (
          <ImagePlaceholder
            label="Ảnh phòng"
            className={cn("size-full", isBooked && "bg-muted text-muted-foreground")}
          />
        )}
        {stay && (
          <Badge
            className={cn(
              "absolute top-3 left-3 gap-1 bg-card",
              stay.isAvailable ? "text-primary-deep" : "text-destructive",
            )}
          >
            {stay.isAvailable ? (
              <CircleCheckIcon aria-hidden="true" className="size-3.5" />
            ) : (
              <CalendarXIcon aria-hidden="true" className="size-3.5" />
            )}
            {stay.isAvailable ? "Còn phòng" : "Đã kín"}
          </Badge>
        )}
      </div>
      <div
        className={cn("flex flex-1 flex-col gap-3 p-4", isHorizontal && "md:py-5 md:pr-5 md:pl-2")}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground">{room.code}</p>
            <Badge variant="secondary" className="font-bold tracking-wide uppercase">
              {ROOM_TYPE_LABELS[room.roomType]}
            </Badge>
          </div>
          <h3
            className={cn(
              "text-lg leading-snug font-semibold",
              isHorizontal && "md:text-xl",
              isBooked && "text-muted-foreground",
            )}
          >
            <Link
              href={paths.room(room.slug)}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {room.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-primary-deep">
            <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
            Cơ sở {room.branch.name} · {room.branch.district}
          </p>
        </div>
        <ul
          aria-label="Thông tin phòng"
          className="flex flex-wrap gap-2 text-sm text-muted-foreground"
        >
          <li className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1">
            <UsersIcon aria-hidden="true" className="size-4" />
            Tối đa {room.maxGuests} khách
          </li>
          {room.areaM2 !== null && (
            <li className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1">
              <MaximizeIcon aria-hidden="true" className="size-4" />
              {room.areaM2} m²
            </li>
          )}
        </ul>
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
          <RoomPrice room={room} stay={stay} kind={kind} />
          {/* Chỉ để nhìn: liên kết thật là tên phòng phủ cả thẻ. */}
          <span
            aria-hidden="true"
            className={cn(
              isBooked
                ? "text-sm font-semibold text-primary-deep underline"
                : buttonVariants({ size: isHorizontal ? "default" : "sm" }),
              "shrink-0",
            )}
          >
            {isBooked ? (
              "Xem lịch"
            ) : (
              <>
                Xem phòng
                {isHorizontal && <ArrowRightIcon className="size-4" />}
              </>
            )}
          </span>
        </div>
      </div>
    </Card>
  );
}

function RoomPrice({
  room,
  stay,
  kind,
}: {
  room: RoomSummary;
  stay: RoomStay | null;
  kind: StayKind;
}) {
  if (stay === null) {
    // Phòng không bán combo giờ thì luôn ghi giá ngày.
    const hourlyPrice = kind === "night" ? null : room.hourlyPriceFrom;
    return (
      <p className="text-sm text-muted-foreground">
        Từ{" "}
        <strong className="text-xl font-bold text-foreground">
          {formatVnd(hourlyPrice ?? room.nightlyPriceFrom)}
        </strong>{" "}
        / {hourlyPrice === null ? "ngày" : `${room.hourlyFromHours} giờ`}
      </p>
    );
  }
  if (!stay.isAvailable) {
    return (
      <p className="text-sm font-semibold text-destructive">
        Đã kín trong {stay.kind === "night" ? "ngày" : "giờ"} bạn chọn
      </p>
    );
  }
  let unit: string;
  if (stay.kind === "overnight") unit = "Combo đêm";
  // Không ghi tên combo: phòng có thể không bán gói khách tìm, giá là của gói rẻ nhất phủ số giờ.
  else if (stay.kind === "hour") unit = `cho ${stay.hours} giờ`;
  else unit = `cho ${stay.nights} đêm`;
  return (
    <p className="flex flex-col text-sm text-muted-foreground">
      <strong className="text-xl font-bold text-foreground">{formatVnd(stay.totalPrice)}</strong>
      {unit}
    </p>
  );
}
