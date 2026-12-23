"use client";

import { skipToken, useQuery } from "@tanstack/react-query";

import { getRoomQuote, type QuoteRequest } from "@/features/rooms/api/get-room-quote";
import type { RoomQuote } from "@/features/rooms/types/room";

/** Trạng thái giá của lựa chọn hiện tại. Chỉ có giá khi API đã trả về. */
export type RoomQuoteState =
  /** Khách chưa chọn đủ ngày hoặc giờ. */
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; quote: RoomQuote }
  | { status: "booked" }
  | { status: "error" };

/** Báo giá từ API khi lựa chọn đủ; đổi lựa chọn thì báo giá lại. */
export function useRoomQuote(roomSlug: string, request: QuoteRequest | null): RoomQuoteState {
  const query = useQuery({
    queryKey: ["room-quote", roomSlug, request],
    queryFn: request ? () => getRoomQuote(roomSlug, request) : skipToken,
  });

  if (request === null) return { status: "idle" };
  if (query.isPending) return { status: "loading" };
  if (query.isError) return { status: "error" };

  switch (query.data.status) {
    case "ok":
      return { status: "ready", quote: query.data.quote };
    case "booked":
      return { status: "booked" };
    case "invalid":
    case "error":
      return { status: "error" };
  }
}
