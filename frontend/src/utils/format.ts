const vndNumber = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** Tiền VND là số nguyên, đơn vị đồng. Ví dụ 714000 → "714.000đ". */
export function formatVnd(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`Tiền VND phải là số nguyên: ${amount}`);
  }
  return `${vndNumber.format(amount)}đ`;
}

const weekdays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

type CalendarDate = { year: number; month: number; day: number };

/**
 * Đọc ngày dạng YYYY-MM-DD mà không qua múi giờ,
 * để ngày nhận và trả phòng không bị lệch khi máy khách ở múi giờ khác.
 */
function parseDate(value: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new RangeError(`Ngày phải có dạng YYYY-MM-DD: ${value}`);
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new RangeError(`Ngày không tồn tại: ${value}`);
  }
  return { year, month, day };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** "2026-12-05" → "05/12/2026". */
export function formatDate(value: string): string {
  const { year, month, day } = parseDate(value);
  return `${pad(day)}/${pad(month)}/${year}`;
}

/** "2026-12-20" → "CN, 20/12/2026". */
export function formatDateWithWeekday(value: string): string {
  const { year, month, day } = parseDate(value);
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${formatDate(value)}`;
}
