import { describe, expect, it } from "vitest";

import {
  availableActions,
  customerEmailLabel,
  formatDateTime,
  formatStay,
} from "./booking-display";

describe("formatStay", () => {
  it("ghi số đêm cho đơn theo đêm", () => {
    expect(formatStay({ kind: "night", checkIn: "2026-01-26", checkOut: "2026-01-28" })).toBe(
      "26/01/2026 → 28/01/2026 (2 đêm)",
    );
  });

  it("ghi giờ nhận và trả cho đơn combo đêm, sang ngày hôm sau", () => {
    expect(formatStay({ kind: "overnight", date: "2026-12-31" })).toBe(
      "31/12/2026 21:00 → 01/01/2027 09:00 (combo đêm)",
    );
  });

  it("ghi khoảng giờ cho đơn theo giờ", () => {
    expect(formatStay({ kind: "hour", date: "2026-01-27", startHour: 14, hours: 3 })).toBe(
      "27/01/2026, 14:00 – 17:00",
    );
  });
});

describe("formatDateTime", () => {
  it("đổi mốc UTC sang giờ Việt Nam", () => {
    expect(formatDateTime("2026-01-26T02:12:00Z")).toBe("26/01/2026 09:12");
  });
});

describe("availableActions", () => {
  it("đơn chờ duyệt có xác nhận, từ chối và hủy", () => {
    expect(availableActions("pending")).toEqual(["confirm", "reject", "cancel"]);
  });

  it("đơn đã xác nhận có hoàn thành và hủy, không có từ chối", () => {
    expect(availableActions("confirmed")).toEqual(["complete", "cancel"]);
  });

  it("đơn đã kết thúc không có thao tác nào", () => {
    expect(availableActions("completed")).toEqual([]);
    expect(availableActions("expired")).toEqual([]);
  });
});

describe("customerEmailLabel", () => {
  it("báo rõ khi đơn không có email", () => {
    expect(customerEmailLabel("")).toBe("Không có email");
    expect(customerEmailLabel("khach@example.com")).toBe("khach@example.com");
  });
});
