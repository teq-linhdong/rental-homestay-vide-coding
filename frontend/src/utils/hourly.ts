/**
 * Thuê theo giờ: một ngày, giờ tròn, trong khung giờ cho thuê của phòng.
 * Giờ `h` là ô [h:00, h+1:00); đơn từ `startHour` kéo dài `hours` giờ chiếm các ô
 * startHour … startHour + hours - 1, và kết thúc lúc startHour + hours.
 */
export type HourlyWindow = {
  /** Giờ mở cửa cho thuê theo giờ, 0–23. */
  openHour: number;
  /** Giờ đóng cửa: đơn phải kết thúc không muộn hơn giờ này, 1–24. */
  closeHour: number;
  /** Số giờ tối thiểu của một đơn. */
  minHours: number;
};

/** Một khung giờ khách chọn. */
export type HourlySlot = { date: string; startHour: number; hours: number };

/** Các ô giờ đã có khách theo ngày (YYYY-MM-DD → danh sách giờ 0–23). API tính, đã gồm cả phần đơn đêm đè sang. */
export type BookedHours = Readonly<Record<string, readonly number[]>>;

/** Các ô giờ của một đơn. */
export function slotHours(startHour: number, hours: number): number[] {
  return Array.from({ length: hours }, (_, index) => startHour + index);
}

/** Số giờ liên tiếp còn trống tính từ `startHour` tới hết giờ đóng cửa; 0 nếu `startHour` ngoài khung hoặc đã kín. */
export function maxFreeHours(
  date: string,
  startHour: number,
  window: HourlyWindow,
  booked: BookedHours,
): number {
  if (startHour < window.openHour || startHour >= window.closeHour) return 0;
  const busy = new Set(booked[date] ?? []);
  let free = 0;
  for (let hour = startHour; hour < window.closeHour && !busy.has(hour); hour += 1) free += 1;
  return free;
}

/**
 * Các giờ bắt đầu chọn được trong ngày: từ `earliestHour` (hôm nay thì sau giờ hiện tại),
 * còn đủ số giờ tối thiểu trước khi gặp giờ kín hoặc giờ đóng cửa.
 */
export function listStartHours(
  date: string,
  window: HourlyWindow,
  booked: BookedHours,
  earliestHour: number = window.openHour,
): number[] {
  const hours: number[] = [];
  for (let hour = Math.max(window.openHour, earliestHour); hour < window.closeHour; hour += 1) {
    if (maxFreeHours(date, hour, window, booked) >= window.minHours) hours.push(hour);
  }
  return hours;
}

/** Các số giờ chọn được khi bắt đầu từ `startHour`: từ tối thiểu tới hết khoảng trống liên tiếp. */
export function listDurations(
  date: string,
  startHour: number,
  window: HourlyWindow,
  booked: BookedHours,
): number[] {
  const max = maxFreeHours(date, startHour, window, booked);
  return Array.from(
    { length: Math.max(0, max - window.minHours + 1) },
    (_, i) => window.minHours + i,
  );
}

/**
 * Đưa lựa chọn của khách về khung giờ hợp lệ gần nhất: giờ bắt đầu không chọn được thì lấy giờ
 * đầu tiên còn trống, số giờ không chọn được thì lấy số giờ tối thiểu. Trả null khi cả ngày không có chỗ.
 */
export function normalizeSlot(
  date: string,
  preferred: { startHour: number; hours: number },
  window: HourlyWindow,
  booked: BookedHours,
  earliestHour: number = window.openHour,
): { startHour: number; hours: number } | null {
  const starts = listStartHours(date, window, booked, earliestHour);
  const startHour = starts.includes(preferred.startHour) ? preferred.startHour : starts[0];
  if (startHour === undefined) return null;
  const durations = listDurations(date, startHour, window, booked);
  const hours = durations.includes(preferred.hours) ? preferred.hours : window.minHours;
  return { startHour, hours };
}

/** Khung giờ nằm trong giờ cho thuê, đủ số giờ tối thiểu và không đè giờ đã kín. */
export function isSlotAllowed(
  slot: HourlySlot,
  window: HourlyWindow,
  booked: BookedHours,
): boolean {
  return (
    Number.isInteger(slot.startHour) &&
    Number.isInteger(slot.hours) &&
    slot.hours >= window.minHours &&
    maxFreeHours(slot.date, slot.startHour, window, booked) >= slot.hours
  );
}
