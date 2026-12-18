import { parseIsoDate } from "@/utils/date";

/** Khoảng ngày [from, to) dạng YYYY-MM-DD; ngày trả không tính đêm ở. */
export type DateRange = { from: string | undefined; to: string | undefined };

export type DateRangeField = "from" | "to";

export type DateRangeStep = { range: DateRange; nextField: DateRangeField; isComplete: boolean };

/**
 * Chọn một ngày trên lịch khoảng ngày.
 * - Đang chọn ngày nhận, hoặc chưa có ngày nhận: ngày đó thành ngày nhận, bỏ ngày trả nếu không còn sau nó.
 * - Đang chọn ngày trả: ngày sau ngày nhận thành ngày trả; ngày không sau ngày nhận thì chọn lại ngày nhận.
 */
export function selectRangeDate(
  range: DateRange,
  date: string,
  field: DateRangeField,
): DateRangeStep {
  const picked = parseIsoDate(date);
  const from = range.from === undefined ? null : parseIsoDate(range.from);

  if (field === "from" || !from || !picked?.isAfter(from, "day")) {
    const to = range.to === undefined ? null : parseIsoDate(range.to);
    const keepTo = field === "from" && to !== null && picked?.isBefore(to, "day") === true;
    const next: DateRange = { from: date, to: keepTo ? range.to : undefined };
    return { range: next, nextField: "to", isComplete: keepTo };
  }

  return { range: { from: range.from, to: date }, nextField: "to", isComplete: true };
}
