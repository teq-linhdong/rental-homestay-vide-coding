import { describe, expect, it } from "vitest";

import { addDays, itemCoversDay, weekDays, weekStartOf, hourRange } from "./calendar-week";

describe("weekStartOf", () => {
  it("đưa ngày về thứ Hai đầu tuần, kể cả khi ngày là Chủ nhật", () => {
    expect(weekStartOf("2026-12-24")).toBe("2026-12-21"); // thứ Năm
    expect(weekStartOf("2026-12-27")).toBe("2026-12-21"); // Chủ nhật
    expect(weekStartOf("2026-12-21")).toBe("2026-12-21"); // thứ Hai
  });
});

describe("weekDays và addDays", () => {
  it("trả bảy ngày liên tiếp từ đầu tuần", () => {
    expect(weekDays("2026-12-21")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
    expect(addDays("2026-12-21", 7)).toBe("2026-12-28");
  });
});

describe("itemCoversDay", () => {
  // Đơn đêm nhận 25/12 lúc 14:00 và trả 27/12 lúc 12:00 (giờ Việt Nam).
  const night = { startAt: "2026-12-25T07:00:00Z", endAt: "2026-12-27T05:00:00Z" };

  it("phủ các đêm từ ngày nhận đến trước ngày trả", () => {
    expect(itemCoversDay(night, "2026-12-25")).toBe(true);
    expect(itemCoversDay(night, "2026-12-26")).toBe(true);
  });

  it("không phủ ngày trả phòng và ngày trước khi nhận", () => {
    expect(itemCoversDay(night, "2026-12-27")).toBe(false);
    expect(itemCoversDay(night, "2026-12-24")).toBe(false);
  });

  it("khung giờ ban ngày phủ đúng ngày của nó", () => {
    const hour = { startAt: "2026-12-29T07:00:00Z", endAt: "2026-12-29T10:00:00Z" }; // 14:00–17:00
    expect(itemCoversDay(hour, "2026-12-29")).toBe(true);
    expect(itemCoversDay(hour, "2026-12-30")).toBe(false);
  });

  it("khung giờ buổi sáng, kể cả kết thúc đúng 12:00, vẫn phủ ngày của nó", () => {
    const morning = { startAt: "2026-12-29T03:00:00Z", endAt: "2026-12-29T05:00:00Z" }; // 10:00–12:00
    const early = { startAt: "2026-12-29T01:00:00Z", endAt: "2026-12-29T03:00:00Z" }; // 08:00–10:00
    expect(itemCoversDay(morning, "2026-12-29")).toBe(true);
    expect(itemCoversDay(early, "2026-12-29")).toBe(true);
  });
});

describe("hourRange", () => {
  it("ghi khung giờ theo giờ Việt Nam cho lượt trong ngày", () => {
    expect(hourRange({ startAt: "2027-01-05T07:00:00Z", endAt: "2027-01-05T10:00:00Z" })).toBe(
      "14–17",
    );
  });

  it("kết thúc đúng nửa đêm thì ghi 24", () => {
    expect(hourRange({ startAt: "2027-01-05T15:00:00Z", endAt: "2027-01-05T17:00:00Z" })).toBe(
      "22–24",
    );
  });

  it("đơn qua đêm không có khung giờ", () => {
    expect(
      hourRange({ startAt: "2027-01-05T07:00:00Z", endAt: "2027-01-06T05:00:00Z" }),
    ).toBeNull();
  });
});
