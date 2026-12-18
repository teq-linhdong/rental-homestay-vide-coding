"use client";

import { createContext, use, useState, type ReactNode } from "react";

import { toBookingHref } from "@/features/rooms/utils/room-stay";
import { countNights } from "@/utils/date";
import type { DateRange } from "@/utils/date-range";

type RoomBooking = {
  roomSlug: string;
  nightlyPriceFrom: number;
  maxGuests: number;
  bookedNights: readonly string[];
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  guests: number;
  onGuestsChange: (guests: number) => void;
  /** Số đêm, null khi chưa chọn đủ ngày. */
  nights: number | null;
  bookingHref: string;
};

const RoomBookingContext = createContext<RoomBooking | null>(null);

type ProviderProps = Pick<
  RoomBooking,
  "roomSlug" | "nightlyPriceFrom" | "maxGuests" | "bookedNights"
> & {
  defaultRange: DateRange;
  defaultGuests: number;
  children: ReactNode;
};

/**
 * Giữ ngày và số khách khách đang chọn, dùng chung cho lịch, khung giá bên phải và thanh đặt
 * phòng ở điện thoại: ba chỗ luôn đi cùng nhau trên trang chi tiết phòng.
 */
export function RoomBookingProvider({
  defaultRange,
  defaultGuests,
  children,
  ...room
}: ProviderProps) {
  const [range, setRange] = useState(defaultRange);
  const [guests, setGuests] = useState(defaultGuests);
  const nights = range.from && range.to ? countNights(range.from, range.to) : null;

  const value: RoomBooking = {
    ...room,
    range,
    onRangeChange: setRange,
    guests,
    onGuestsChange: setGuests,
    nights,
    bookingHref: toBookingHref(room.roomSlug, range, guests),
  };
  return <RoomBookingContext value={value}>{children}</RoomBookingContext>;
}

export function useRoomBooking(): RoomBooking {
  const value = use(RoomBookingContext);
  if (!value) throw new Error("useRoomBooking phải nằm trong RoomBookingProvider");
  return value;
}
