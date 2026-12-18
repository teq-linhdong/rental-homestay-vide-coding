import { z } from "zod";

import { parseIsoDate } from "@/utils/date";

export const MAX_GUESTS = 6;
export const DEFAULT_GUESTS = 2;

/** Tham số tìm phòng trên URL: /phong?nhan=YYYY-MM-DD&tra=YYYY-MM-DD&khach=2 */
export type RoomSearch = {
  checkIn?: string | undefined;
  checkOut?: string | undefined;
  guests?: number | undefined;
};

/** Giá trị đang nhập trong form; ô trống là "". */
export type RoomSearchInput = { checkIn: string; checkOut: string; guests: string };

export type RoomSearchErrors = Partial<Record<"checkIn" | "checkOut", string>>;

export type RoomSearchResult =
  { isValid: true; search: RoomSearch } | { isValid: false; errors: RoomSearchErrors };

/**
 * Kiểm tra form tìm phòng. Có thể bỏ trống cả hai ngày để xem mọi phòng,
 * nhưng đã chọn một ngày thì phải chọn đủ cả hai.
 */
export function validateRoomSearch(input: RoomSearchInput, today: string): RoomSearchResult {
  const errors: RoomSearchErrors = {};
  const checkIn = input.checkIn === "" ? undefined : input.checkIn;
  const checkOut = input.checkOut === "" ? undefined : input.checkOut;

  const checkInDate = checkIn === undefined ? undefined : parseIsoDate(checkIn);
  const checkOutDate = checkOut === undefined ? undefined : parseIsoDate(checkOut);

  if (checkInDate === null) {
    errors.checkIn = "Ngày nhận phòng không hợp lệ";
  } else if (checkInDate?.isBefore(parseIsoDate(today), "day")) {
    errors.checkIn = "Ngày nhận phòng đã qua";
  } else if (checkInDate === undefined && checkOutDate !== undefined) {
    errors.checkIn = "Chọn ngày nhận phòng";
  }

  if (checkOutDate === null) {
    errors.checkOut = "Ngày trả phòng không hợp lệ";
  } else if (checkOutDate === undefined && checkInDate !== undefined) {
    errors.checkOut = "Chọn ngày trả phòng";
  } else if (checkInDate && checkOutDate && !checkOutDate.isAfter(checkInDate, "day")) {
    errors.checkOut = "Ngày trả phòng phải sau ngày nhận phòng";
  }

  const guests = z.coerce.number().int().min(1).max(MAX_GUESTS).safeParse(input.guests);

  if (Object.keys(errors).length > 0) return { isValid: false, errors };
  return {
    isValid: true,
    search: { checkIn, checkOut, guests: guests.success ? guests.data : undefined },
  };
}

/** Chuỗi truy vấn cho trang danh sách phòng, bỏ qua tham số không có giá trị. */
export function toRoomSearchQuery(search: RoomSearch): string {
  const params = new URLSearchParams();
  if (search.checkIn) params.set("nhan", search.checkIn);
  if (search.checkOut) params.set("tra", search.checkOut);
  if (search.guests !== undefined) params.set("khach", String(search.guests));
  return params.toString();
}
