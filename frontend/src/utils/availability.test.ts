import { describe, expect, it } from "vitest";

import { isDayDisabled, isRangeFree, listNights } from "./availability";

const booked = new Set(["2026-12-24", "2026-12-25"]);

describe("listNights", () => {
  it("không tính ngày trả", () => {
    expect(listNights("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
  });

  it.each([
    ["2026-12-20", "2026-12-20"],
    ["2026-12-22", "2026-12-20"],
    ["2026-02-30", "2026-03-02"],
  ])("trả rỗng với %s → %s", (from, to) => {
    expect(listNights(from, to)).toEqual([]);
  });
});

describe("isRangeFree", () => {
  it("khách mới nhận được đúng ngày khách cũ trả", () => {
    expect(isRangeFree("2026-12-22", "2026-12-24", booked)).toBe(true);
  });

  it("khách mới trả đúng ngày khách sau nhận", () => {
    expect(isRangeFree("2026-12-26", "2026-12-28", booked)).toBe(true);
  });

  it("báo kín khi khoảng chứa một đêm đã kín", () => {
    expect(isRangeFree("2026-12-23", "2026-12-25", booked)).toBe(false);
    expect(isRangeFree("2026-12-20", "2026-12-30", booked)).toBe(false);
  });
});

describe("isDayDisabled", () => {
  const base = { booked, minDate: "2026-12-18" } as const;

  it("khóa ngày đã qua", () => {
    expect(isDayDisabled({ ...base, day: "2026-12-17", field: "from", from: undefined })).toBe(
      true,
    );
    expect(isDayDisabled({ ...base, day: "2026-12-18", field: "from", from: undefined })).toBe(
      false,
    );
  });

  it("khi chọn ngày nhận: khóa ngày có đêm đã kín", () => {
    expect(isDayDisabled({ ...base, day: "2026-12-24", field: "from", from: undefined })).toBe(
      true,
    );
    expect(isDayDisabled({ ...base, day: "2026-12-26", field: "from", from: undefined })).toBe(
      false,
    );
  });

  it("khi chọn ngày trả: ngày đầu tiên của chuỗi kín vẫn chọn được, các ngày sau thì không", () => {
    const rule = { ...base, field: "to", from: "2026-12-22" } as const;
    expect(isDayDisabled({ ...rule, day: "2026-12-24" })).toBe(false);
    expect(isDayDisabled({ ...rule, day: "2026-12-25" })).toBe(true);
    expect(isDayDisabled({ ...rule, day: "2026-12-28" })).toBe(true);
  });

  it("khi chọn ngày trả: ngày không sau ngày nhận là chọn lại ngày nhận", () => {
    const rule = { ...base, field: "to", from: "2026-12-22" } as const;
    expect(isDayDisabled({ ...rule, day: "2026-12-20" })).toBe(false);
    expect(isDayDisabled({ ...rule, day: "2026-12-24" })).toBe(false);
  });
});
