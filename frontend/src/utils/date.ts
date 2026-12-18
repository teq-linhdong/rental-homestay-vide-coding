import { dayjs, ISO_DATE_FORMAT, VIETNAM_TIME_ZONE, type Dayjs } from "@/lib/dayjs";

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD, bất kể múi giờ của máy. */
export function todayInVietnam(now: Date = new Date()): string {
  return dayjs(now).tz(VIETNAM_TIME_ZONE).format(ISO_DATE_FORMAT);
}

/**
 * Đọc ngày dạng YYYY-MM-DD theo kiểu chặt: sai dạng hay ngày không tồn tại (30/02) trả null.
 * Kết quả chỉ dùng để so sánh và định dạng theo ngày, không dùng giờ của nó.
 */
export function parseIsoDate(value: string): Dayjs | null {
  const date = dayjs(value, ISO_DATE_FORMAT, true);
  return date.isValid() ? date : null;
}

/** Date của lịch (nửa đêm giờ máy) → "YYYY-MM-DD", lấy đúng ngày đang hiện trên lịch. */
export function toIsoDate(date: Date): string {
  return dayjs(date).format(ISO_DATE_FORMAT);
}

/** "YYYY-MM-DD" → Date nửa đêm giờ máy, để đưa vào lịch. Ngày không hợp lệ trả undefined. */
export function toCalendarDate(value: string | undefined): Date | undefined {
  return value === undefined ? undefined : parseIsoDate(value)?.toDate();
}

/** Số đêm giữa hai ngày, chỉ để hiển thị. Giá vẫn do API tính. */
export function countNights(from: string, to: string): number | null {
  const start = parseIsoDate(from);
  const end = parseIsoDate(to);
  if (!start || !end) return null;
  return end.diff(start, "day");
}

/** Giờ hiện tại (0–23) theo giờ Việt Nam, bất kể múi giờ của máy. */
export function hourInVietnam(now: Date = new Date()): number {
  return dayjs(now).tz(VIETNAM_TIME_ZONE).hour();
}
