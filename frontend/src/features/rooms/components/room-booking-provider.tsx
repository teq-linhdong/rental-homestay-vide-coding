"use client";

import { createContext, use, useState, type ReactNode } from "react";

import type { QuoteRequest } from "@/features/rooms/api/get-room-quote";
import { useRoomQuote, type RoomQuoteState } from "@/features/rooms/hooks/use-room-quote";
import type { HourlyRule } from "@/features/rooms/types/room";
import type { StayKind } from "@/features/rooms/utils/room-search";
import { toBookingHref, type StaySelection } from "@/features/rooms/utils/room-stay";
import { countNights, hourInVietnam, todayInVietnam } from "@/utils/date";
import type { DateRange } from "@/utils/date-range";
import { normalizeSlot, type BookedHours, type HourlySlot } from "@/utils/hourly";

type HourPreference = { startHour: number; hours: number };

/** Khách vào trang với ngày giờ mà phòng đã kín: không cho chọn lại và đặt phòng này. */
export type RoomUnavailable = {
  /** Thời gian khách đã chọn, như "20/12 – 22/12". */
  stay: string;
  /** Danh sách phòng với cùng ngày giờ, để khách tìm phòng khác. */
  alternativesHref: string;
};

type RoomBooking = {
  roomSlug: string;
  nightlyPriceFrom: number;
  hourlyPriceFrom: number;
  maxGuests: number;
  bookedNights: readonly string[];
  hourly: HourlyRule;
  bookedHours: BookedHours;
  kind: StayKind;
  onKindChange: (kind: StayKind) => void;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  /** Theo giờ: ngày khách chọn và giờ muốn thuê (chưa chuẩn hóa theo giờ còn trống). */
  date: string | undefined;
  onDateChange: (date: string | undefined) => void;
  hourPreference: HourPreference;
  onHourPreferenceChange: (value: HourPreference) => void;
  /** Giờ sớm nhất chọn được trong ngày đã chọn: hôm nay thì sau giờ hiện tại. */
  earliestHour: number | undefined;
  guests: number;
  onGuestsChange: (guests: number) => void;
  /** Số đêm, null khi chưa chọn đủ ngày hoặc đang thuê theo giờ. */
  nights: number | null;
  /** Khung giờ đã chuẩn hóa; null khi chưa chọn ngày hoặc ngày không còn chỗ. */
  slot: HourlySlot | null;
  /** Tổng tiền của lựa chọn hiện tại, do API báo giá; null khi chưa có giá. */
  total: number | null;
  /** Số lượng và đơn vị của `total`, như "2 đêm" hay "3 giờ"; null khi chưa có giá. */
  quantityLabel: string | null;
  /** Trạng thái báo giá, để khung giá báo đang tính, đã kín hoặc lỗi. */
  quote: RoomQuoteState;
  bookingHref: string;
  /** Khác null khi phòng đã kín trong ngày giờ khách chọn từ URL: lịch và nút đặt bị khóa. */
  unavailable: RoomUnavailable | null;
};

const RoomBookingContext = createContext<RoomBooking | null>(null);

type ProviderProps = Pick<
  RoomBooking,
  | "roomSlug"
  | "nightlyPriceFrom"
  | "hourlyPriceFrom"
  | "maxGuests"
  | "bookedNights"
  | "hourly"
  | "bookedHours"
  | "unavailable"
> & {
  defaultKind: StayKind;
  defaultRange: DateRange;
  defaultSlot: HourlySlot | undefined;
  defaultGuests: number;
  children: ReactNode;
};

/**
 * Giữ kiểu thuê, ngày giờ và số khách khách đang chọn, dùng chung cho lịch, khung giá bên phải và
 * thanh đặt phòng ở điện thoại: ba chỗ luôn đi cùng nhau trên trang chi tiết phòng.
 */
export function RoomBookingProvider({
  defaultKind,
  defaultRange,
  defaultSlot,
  defaultGuests,
  children,
  ...room
}: ProviderProps) {
  const [kind, setKind] = useState(defaultKind);
  const [range, setRange] = useState(defaultRange);
  const [date, setDate] = useState(defaultSlot?.date);
  const [hourPreference, setHourPreference] = useState<HourPreference>({
    startHour: defaultSlot?.startHour ?? 14,
    hours: defaultSlot?.hours ?? room.hourly.minHours,
  });
  const [guests, setGuests] = useState(defaultGuests);

  const nights =
    kind === "night" && range.from && range.to ? countNights(range.from, range.to) : null;
  const earliestHour = date === todayInVietnam() ? hourInVietnam() + 1 : undefined;
  const normalized =
    kind === "hour" && date !== undefined
      ? normalizeSlot(date, hourPreference, room.hourly, room.bookedHours, earliestHour)
      : null;
  const slot = date !== undefined && normalized ? { date, ...normalized } : null;

  const selection: StaySelection =
    kind === "hour" ? { kind: "hour", slot: slot ?? undefined } : { kind: "night", range };
  const quoteRequest: QuoteRequest | null =
    kind === "hour"
      ? slot && { kind: "hour", date: slot.date, startHour: slot.startHour, hours: slot.hours }
      : range.from && range.to && nights !== null && nights > 0
        ? { kind: "night", checkIn: range.from, checkOut: range.to }
        : null;
  const quote = useRoomQuote(room.roomSlug, quoteRequest);
  const total = quote.status === "ready" ? quote.quote.totalPrice : null;
  const quantityLabel =
    quote.status === "ready"
      ? quote.quote.kind === "hour"
        ? `${quote.quote.hours} giờ`
        : `${quote.quote.nights} đêm`
      : null;

  const value: RoomBooking = {
    ...room,
    kind,
    onKindChange: setKind,
    range,
    onRangeChange: setRange,
    date,
    onDateChange: setDate,
    hourPreference,
    onHourPreferenceChange: setHourPreference,
    earliestHour,
    guests,
    onGuestsChange: setGuests,
    nights,
    slot,
    total,
    quantityLabel,
    quote,
    bookingHref: toBookingHref(room.roomSlug, selection, guests),
  };
  return <RoomBookingContext value={value}>{children}</RoomBookingContext>;
}

export function useRoomBooking(): RoomBooking {
  const value = use(RoomBookingContext);
  if (!value) throw new Error("useRoomBooking phải nằm trong RoomBookingProvider");
  return value;
}
