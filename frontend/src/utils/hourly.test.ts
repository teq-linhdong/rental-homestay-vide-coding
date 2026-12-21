import { describe, expect, it } from "vitest";

import {
  isSlotAllowed,
  listDurations,
  listStartHours,
  maxFreeHours,
  normalizeSlot,
  type HourlyWindow,
} from "./hourly";

const window: HourlyWindow = { openHour: 8, closeHour: 22, minHours: 2 };
const day = "2026-12-20";

describe("maxFreeHours", () => {
  it("đếm tới giờ đóng cửa khi không có giờ kín", () => {
    expect(maxFreeHours(day, 8, window, {})).toBe(14);
    expect(maxFreeHours(day, 20, window, {})).toBe(2);
  });

  it("dừng ở giờ kín gần nhất", () => {
    expect(maxFreeHours(day, 8, window, { [day]: [12] })).toBe(4);
  });

  it("trả 0 khi bắt đầu ngoài khung hoặc đúng giờ kín", () => {
    expect(maxFreeHours(day, 7, window, {})).toBe(0);
    expect(maxFreeHours(day, 22, window, {})).toBe(0);
    expect(maxFreeHours(day, 12, window, { [day]: [12] })).toBe(0);
  });

  it("chỉ tính giờ kín của đúng ngày", () => {
    expect(maxFreeHours(day, 8, window, { "2026-12-21": [9] })).toBe(14);
  });
});

describe("listStartHours", () => {
  it("bỏ giờ cuối vì không đủ số giờ tối thiểu", () => {
    expect(listStartHours(day, window, {}).at(-1)).toBe(20);
  });

  it("bỏ giờ chỉ còn trống một giờ giữa hai đơn", () => {
    // Trống 8–9 rồi kín 10, và trống 11 lẻ loi trước giờ kín 12.
    const booked = { [day]: [10, 12] };
    expect(listStartHours(day, window, booked).slice(0, 3)).toEqual([8, 13, 14]);
  });

  it("hôm nay chỉ cho giờ từ giờ sớm nhất", () => {
    expect(listStartHours(day, window, {}, 15)[0]).toBe(15);
  });

  it("trả rỗng khi cả ngày kín hoặc đã hết giờ", () => {
    const all = Array.from({ length: 24 }, (_, hour) => hour);
    expect(listStartHours(day, window, { [day]: all })).toEqual([]);
    expect(listStartHours(day, window, {}, 21)).toEqual([]);
  });
});

describe("listDurations", () => {
  it("đi từ số giờ tối thiểu tới hết khoảng trống", () => {
    expect(listDurations(day, 18, window, {})).toEqual([2, 3, 4]);
    expect(listDurations(day, 8, window, { [day]: [11] })).toEqual([2, 3]);
  });
});

describe("normalizeSlot", () => {
  it("giữ lựa chọn khi còn hợp lệ", () => {
    expect(normalizeSlot(day, { startHour: 14, hours: 3 }, window, {})).toEqual({
      startHour: 14,
      hours: 3,
    });
  });

  it("chuyển sang giờ trống đầu tiên khi giờ muốn thuê đã kín", () => {
    expect(normalizeSlot(day, { startHour: 14, hours: 3 }, window, { [day]: [14, 15] })).toEqual({
      startHour: 8,
      hours: 3,
    });
  });

  it("về số giờ tối thiểu khi số giờ muốn thuê vượt chỗ trống", () => {
    expect(normalizeSlot(day, { startHour: 20, hours: 5 }, window, {})).toEqual({
      startHour: 20,
      hours: 2,
    });
  });

  it("trả null khi ngày không còn chỗ", () => {
    expect(normalizeSlot(day, { startHour: 14, hours: 2 }, window, {}, 23)).toBeNull();
  });
});

describe("isSlotAllowed", () => {
  const slot = (startHour: number, hours: number) => ({ date: day, startHour, hours });

  it("chấp nhận khung kết thúc đúng giờ đóng cửa và liền sau giờ kín", () => {
    expect(isSlotAllowed(slot(20, 2), window, {})).toBe(true);
    expect(isSlotAllowed(slot(12, 2), window, { [day]: [10, 11] })).toBe(true);
  });

  it("từ chối khung đè giờ kín, vượt giờ đóng cửa hoặc dưới số giờ tối thiểu", () => {
    expect(isSlotAllowed(slot(9, 3), window, { [day]: [11] })).toBe(false);
    expect(isSlotAllowed(slot(21, 2), window, {})).toBe(false);
    expect(isSlotAllowed(slot(14, 1), window, {})).toBe(false);
    expect(isSlotAllowed(slot(14, 2.5), window, {})).toBe(false);
  });
});
