"use client";

import { createContext, use, useState, type ReactNode } from "react";

import type { QuoteRequest } from "@/features/rooms/api/get-room-quote";
import { useRoomQuote, type RoomQuoteState } from "@/features/rooms/hooks/use-room-quote";
import type { ComboPrices, HourlyRule } from "@/features/rooms/types/room";
import { DEFAULT_START_HOUR, type StayKind } from "@/features/rooms/utils/room-search";
import { toBookingHref, type StaySelection } from "@/features/rooms/utils/room-stay";
import {
  COMBO_HOURS,
  comboForHours,
  comboWindow,
  isOvernightAllowed,
  offeredHourCombos,
  type ComboChoice,
  type HourCombo,
} from "@/utils/combo";
import { countNights, hourInVietnam, todayInVietnam } from "@/utils/date";
import type { DateRange } from "@/utils/date-range";
import {
  maxFreeHours,
  normalizeSlot,
  type BookedHours,
  type HourlySlot,
  type HourlyWindow,
} from "@/utils/hourly";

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
  /** Giá gói theo giờ ngắn nhất; null khi phòng không bán combo giờ. */
  hourlyPriceFrom: number | null;
  hourlyFromHours: number | null;
  comboPrices: ComboPrices;
  /** Các gói phòng bán; rỗng là phòng chỉ đặt theo ngày. */
  comboChoices: readonly ComboChoice[];
  checkInTime: string;
  checkOutTime: string;
  maxGuests: number;
  bookedNights: readonly string[];
  hourly: HourlyRule;
  bookedHours: BookedHours;
  kind: StayKind;
  onKindChange: (kind: "night") => void;
  /** Combo đang chọn (kể cả khi đang xem theo ngày). */
  combo: ComboChoice;
  /** Chọn combo cũng chuyển sang đặt combo. */
  onComboChange: (combo: ComboChoice) => void;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  /** Combo: ngày khách chọn. */
  date: string | undefined;
  onDateChange: (date: string | undefined) => void;
  /** Combo theo giờ: giờ nhận khách muốn (chưa chuẩn hóa theo giờ còn trống). */
  startHour: number;
  onStartHourChange: (hour: number) => void;
  /** Giờ thêm của khung giờ đang xem, đã chuẩn hóa; âm khi thuê ngắn hơn gói đang chọn. */
  extraHours: number;
  onExtraHoursChange: (hours: number) => void;
  canAddHour: boolean;
  /** Mức thấp nhất của `extraHours`: âm khi khách vào với số giờ ngắn hơn gói đang chọn. */
  minExtraHours: number;
  /** Khung giờ của combo đang chọn; số giờ tối thiểu hạ xuống khi khách thuê ngắn hơn gói. */
  slotWindow: HourlyWindow;
  /** Giờ sớm nhất chọn được trong ngày đã chọn: hôm nay thì sau giờ hiện tại. */
  earliestHour: number | undefined;
  guests: number;
  onGuestsChange: (guests: number) => void;
  /** Số đêm, null khi chưa chọn đủ ngày hoặc đang đặt combo. */
  nights: number | null;
  /** Khung giờ đã chuẩn hóa của combo theo giờ; null khi chưa chọn ngày hoặc ngày không còn chỗ. */
  slot: HourlySlot | null;
  /** Ngày nhận của combo đêm; null khi chưa chọn hoặc đêm đó đã kín. */
  overnightDate: string | null;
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
  | "hourlyFromHours"
  | "comboPrices"
  | "checkInTime"
  | "checkOutTime"
  | "maxGuests"
  | "bookedNights"
  | "hourly"
  | "bookedHours"
  | "unavailable"
> & {
  defaultKind: StayKind;
  defaultRange: DateRange;
  defaultSlot: HourlySlot | undefined;
  defaultCombo?: HourCombo | undefined;
  defaultOvernightDate?: string | undefined;
  defaultGuests: number;
  children: ReactNode;
};

/**
 * Giữ kiểu đặt, ngày giờ và số khách khách đang chọn, dùng chung cho lịch, khung giá bên phải và
 * thanh đặt phòng ở điện thoại: ba chỗ luôn đi cùng nhau trên trang chi tiết phòng.
 */
export function RoomBookingProvider({
  defaultKind,
  defaultRange,
  defaultSlot,
  defaultCombo,
  defaultOvernightDate,
  defaultGuests,
  children,
  ...room
}: ProviderProps) {
  const hourCombos = offeredHourCombos(room.comboPrices);
  const comboChoices: ComboChoice[] = [
    ...hourCombos,
    ...(room.comboPrices.overnight === null ? [] : ["overnight" as const]),
  ];
  // Khách tìm gói phòng không bán (ví dụ 2h ở phòng bán 3h): giữ số giờ, đổi sang gói gần nhất.
  const wantedHours = defaultSlot?.hours ?? (defaultCombo ? COMBO_HOURS[defaultCombo] : undefined);
  const initialHourCombo =
    defaultCombo && hourCombos.includes(defaultCombo)
      ? defaultCombo
      : comboForHours(
          defaultSlot?.startHour ?? DEFAULT_START_HOUR,
          wantedHours ?? COMBO_HOURS["2h"],
          hourCombos,
        );
  const [isCombo, setIsCombo] = useState(
    (defaultKind === "hour" && hourCombos.length > 0) ||
      (defaultKind === "overnight" && comboChoices.includes("overnight")),
  );
  const [combo, setCombo] = useState<ComboChoice>(
    defaultKind === "overnight" || hourCombos.length === 0 ? "overnight" : initialHourCombo,
  );
  const [range, setRange] = useState(defaultRange);
  const [date, setDate] = useState(defaultSlot?.date ?? defaultOvernightDate);
  const [startHour, setStartHour] = useState(defaultSlot?.startHour ?? DEFAULT_START_HOUR);
  const [wantedExtra, setWantedExtra] = useState(
    wantedHours === undefined ? 0 : wantedHours - COMBO_HOURS[initialHourCombo],
  );
  const [guests, setGuests] = useState(defaultGuests);

  const kind: StayKind = !isCombo ? "night" : combo === "overnight" ? "overnight" : "hour";
  const nights =
    kind === "night" && range.from && range.to ? countNights(range.from, range.to) : null;
  const today = todayInVietnam();
  const earliestHour = date === today ? hourInVietnam() + 1 : undefined;

  // Chưa chọn ngày thì chuẩn hóa trên một ngày không có giờ kín, để nút thêm giờ vẫn đúng khung.
  const hourCombo = combo === "overnight" ? initialHourCombo : combo;
  const wanted = COMBO_HOURS[hourCombo] + wantedExtra;
  const fullWindow = comboWindow(room.hourly, hourCombo);
  // Thuê ngắn hơn gói vẫn được, tính giá gói đó; không xuống dưới số giờ tối thiểu chung.
  const slotWindow = {
    ...fullWindow,
    minHours: Math.max(room.hourly.minHours, Math.min(fullWindow.minHours, wanted)),
  };
  const day = date ?? "";
  const normalized = normalizeSlot(
    day,
    { startHour, hours: wanted },
    slotWindow,
    room.bookedHours,
    earliestHour,
  );
  const slot = kind === "hour" && date !== undefined && normalized ? { date, ...normalized } : null;
  const extraHours = normalized ? normalized.hours - COMBO_HOURS[hourCombo] : 0;
  const canAddHour =
    normalized !== null &&
    normalized.hours < maxFreeHours(day, normalized.startHour, slotWindow, room.bookedHours);
  const overnightDate =
    kind === "overnight" &&
    date !== undefined &&
    isOvernightAllowed(date, room.bookedHours, today, hourInVietnam())
      ? date
      : null;

  let selection: StaySelection;
  let quoteRequest: QuoteRequest | null = null;
  if (kind === "hour") {
    // API từ chối gói đang bán mà dài hơn khoảng thuê, nên khoảng ngắn hơn thì không gửi gói.
    const chosen = extraHours < 0 ? undefined : hourCombo;
    selection = { kind, slot: slot ?? undefined, combo: chosen };
    if (slot) quoteRequest = { kind, ...slot, combo: chosen };
  } else if (kind === "overnight") {
    selection = { kind, date: overnightDate ?? undefined };
    if (overnightDate) quoteRequest = { kind, date: overnightDate };
  } else {
    selection = { kind, range };
    if (range.from && range.to && nights !== null && nights > 0) {
      quoteRequest = { kind, checkIn: range.from, checkOut: range.to };
    }
  }
  const quote = useRoomQuote(room.roomSlug, quoteRequest);
  const total = quote.status === "ready" ? quote.quote.totalPrice : null;
  let quantityLabel: string | null = null;
  if (quote.status === "ready") {
    if (quote.quote.kind === "hour") quantityLabel = `${quote.quote.hours} giờ`;
    else if (quote.quote.kind === "overnight") quantityLabel = "Combo đêm";
    else quantityLabel = `${quote.quote.nights} đêm`;
  }

  const value: RoomBooking = {
    ...room,
    kind,
    onKindChange: () => setIsCombo(false),
    comboChoices,
    combo,
    onComboChange: (next) => {
      setCombo(next);
      setWantedExtra((extra) => Math.max(0, extra));
      setIsCombo(true);
    },
    range,
    onRangeChange: setRange,
    date,
    onDateChange: setDate,
    startHour,
    onStartHourChange: setStartHour,
    extraHours,
    onExtraHoursChange: setWantedExtra,
    canAddHour,
    // Giữ được đường quay lại số giờ khách tìm sau khi bấm thêm giờ.
    minExtraHours:
      hourCombo === initialHourCombo && wantedHours !== undefined
        ? Math.min(0, wantedHours - COMBO_HOURS[hourCombo])
        : 0,
    slotWindow,
    earliestHour,
    guests,
    onGuestsChange: setGuests,
    nights,
    slot,
    overnightDate,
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
