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
