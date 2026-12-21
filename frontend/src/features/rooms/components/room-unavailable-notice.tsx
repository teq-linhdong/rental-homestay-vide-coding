"use client";

import { BanIcon } from "lucide-react";
import Link from "next/link";

import type { RoomUnavailable } from "@/features/rooms/components/room-booking-provider";

/** Báo phòng đã kín trong ngày giờ khách chọn, kèm đường sang các phòng khác cùng ngày giờ. */
export function RoomUnavailableNotice({ unavailable }: { unavailable: RoomUnavailable }) {
  return (
    <div
      role="status"
      className="flex flex-col gap-1 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
    >
      <p className="flex items-center gap-2 font-semibold text-destructive">
        <BanIcon aria-hidden="true" className="size-4 shrink-0" />
        Phòng đã kín trong ngày bạn chọn
      </p>
      <p className="text-muted-foreground">
        {unavailable.stay} đã có khách nên không đặt được phòng này.{" "}
        <Link
          href={unavailable.alternativesHref}
          className="font-semibold text-primary-deep underline"
        >
          Xem phòng khác còn trống
        </Link>
      </p>
    </div>
  );
}
