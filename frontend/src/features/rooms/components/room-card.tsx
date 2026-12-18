import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";
import type { RoomSummary } from "@/features/rooms/types/room";
import { formatVnd } from "@/utils/format";

export function RoomCard({ room }: { room: RoomSummary }) {
  const details = [`${room.maxGuests} khách`];
  if (room.areaM2 !== null) details.push(`${room.areaM2} m²`);

  return (
    <Card className="group relative gap-0 overflow-hidden py-0 shadow-none transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md">
      <div className="relative aspect-[4/3]">
        {room.coverImage ? (
          <Image
            src={room.coverImage.url}
            alt={room.coverImage.alt}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover"
          />
        ) : (
          <ImagePlaceholder label="Ảnh phòng" className="size-full" />
        )}
      </div>
      <div className="flex flex-col gap-2 p-4">
        <h3 className="text-lg font-semibold">
          {/* Cả thẻ bấm được nhờ lớp phủ của liên kết. */}
          <Link
            href={paths.room(room.slug)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {room.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
        {room.tags.length > 0 && (
          <ul aria-label="Tiện nghi" className="flex flex-wrap gap-2">
            {room.tags.map((tag) => (
              <li key={tag}>
                <Badge variant="secondary">{tag}</Badge>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted-foreground">
          Từ{" "}
          <strong className="text-xl font-bold text-foreground">
            {formatVnd(room.nightlyPriceFrom)}
          </strong>{" "}
          / đêm
        </p>
      </div>
    </Card>
  );
}
