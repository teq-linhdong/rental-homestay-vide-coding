import { describe, expect, it } from "vitest";

import { selectRangeDate } from "./date-range";

const empty = { from: undefined, to: undefined };

describe("selectRangeDate", () => {
  it("chọn ngày nhận trước rồi chuyển sang ngày trả", () => {
    expect(selectRangeDate(empty, "2026-12-20", "from")).toEqual({
      range: { from: "2026-12-20", to: undefined },
      nextField: "to",
      isComplete: false,
    });
  });

  it("đang chọn ngày trả mà chưa có ngày nhận thì ngày đó thành ngày nhận", () => {
    expect(selectRangeDate(empty, "2026-12-20", "to").range).toEqual({
      from: "2026-12-20",
      to: undefined,
    });
  });

  it("chọn ngày trả sau ngày nhận, kể cả qua năm", () => {
    expect(selectRangeDate({ from: "2026-12-31", to: undefined }, "2027-01-02", "to")).toEqual({
      range: { from: "2026-12-31", to: "2027-01-02" },
      nextField: "to",
      isComplete: true,
    });
  });

  it("ngày trả không sau ngày nhận thì chọn lại ngày nhận", () => {
    expect(
      selectRangeDate({ from: "2026-12-20", to: undefined }, "2026-12-20", "to").range,
    ).toEqual({ from: "2026-12-20", to: undefined });
    expect(
      selectRangeDate({ from: "2026-12-20", to: undefined }, "2026-12-18", "to").range,
    ).toEqual({ from: "2026-12-18", to: undefined });
  });

  it("đổi ngày nhận vẫn giữ ngày trả nếu ngày trả còn sau nó", () => {
    expect(selectRangeDate({ from: "2026-12-20", to: "2026-12-25" }, "2026-12-22", "from")).toEqual(
      { range: { from: "2026-12-22", to: "2026-12-25" }, nextField: "to", isComplete: true },
    );
  });

  it("đổi ngày nhận sang sau ngày trả thì bỏ ngày trả", () => {
    expect(
      selectRangeDate({ from: "2026-12-20", to: "2026-12-25" }, "2026-12-25", "from").range,
    ).toEqual({ from: "2026-12-25", to: undefined });
  });
});
