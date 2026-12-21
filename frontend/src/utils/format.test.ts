import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateWithWeekday,
  formatHour,
  formatHourRange,
  formatVnd,
} from "./format";

describe("formatVnd", () => {
  it.each([
    [0, "0đ"],
    [500, "500đ"],
    [714000, "714.000đ"],
    [15000000, "15.000.000đ"],
  ])("hiển thị %i thành %s", (amount, expected) => {
    expect(formatVnd(amount)).toBe(expected);
  });

  it("từ chối số lẻ vì tiền VND luôn là số nguyên", () => {
    expect(() => formatVnd(1000.5)).toThrow();
  });
});

describe("formatDate", () => {
  it("hiển thị ngày theo dạng dd/mm/yyyy", () => {
    expect(formatDate("2026-12-05")).toBe("05/12/2026");
  });

  it.each(["2026-02-30", "2026-13-01", "20/12/2026", "2026-12-20T00:00:00Z"])(
    "từ chối chuỗi không phải ngày hợp lệ: %s",
    (value) => {
      expect(() => formatDate(value)).toThrow();
    },
  );
});

describe("formatDateWithWeekday", () => {
  it.each([
    ["2026-12-20", "CN, 20/12/2026"],
    ["2026-12-21", "T2, 21/12/2026"],
    ["2026-12-31", "T5, 31/12/2026"],
    ["2027-01-01", "T6, 01/01/2027"],
    ["2028-02-29", "T3, 29/02/2028"],
  ])("hiển thị %s thành %s", (value, expected) => {
    expect(formatDateWithWeekday(value)).toBe(expected);
  });
});

describe("formatHour", () => {
  it.each([
    [8, "08:00"],
    [14, "14:00"],
    [24, "24:00"],
  ])("hiển thị %i giờ thành %s", (hour, expected) => {
    expect(formatHour(hour)).toBe(expected);
  });

  it("hiển thị khoảng giờ theo giờ bắt đầu và số giờ", () => {
    expect(formatHourRange(14, 3)).toBe("14:00 – 17:00");
    expect(formatHourRange(20, 2)).toBe("20:00 – 22:00");
  });
});
