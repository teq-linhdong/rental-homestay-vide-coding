// en-CA định dạng ngày theo YYYY-MM-DD.
const vietnamDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD, bất kể múi giờ của máy. */
export function todayInVietnam(now: Date = new Date()): string {
  return vietnamDate.format(now);
}
