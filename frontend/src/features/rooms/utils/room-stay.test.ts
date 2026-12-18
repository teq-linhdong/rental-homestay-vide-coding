import { describe, expect, it } from "vitest";

import { isBookingAllowed, parseBookingQuery, toBookingHref } from "./room-stay";

describe("toBookingHref", () => {
  it("ghi phòng, ngày và số khách lên URL", () => {
    expect(toBookingHref("phong-ban-cong", { from: "2026-12-20", to: "2026-12-22" }, 2)).toBe(
      "/dat-phong?phong=phong-ban-cong&nhan=2026-12-20&tra=2026-12-22&khach=2",
    );
  });

  it("bỏ ngày khi khách chưa chọn", () => {
    expect(toBookingHref("phong-ban-cong", { from: undefined, to: undefined }, 1)).toBe(
      "/dat-phong?phong=phong-ban-cong&khach=1",
    );
  });
});

describe("parseBookingQuery", () => {
  const params = { phong: "phong-ban-cong", nhan: "2026-12-20", tra: "2026-12-22", khach: "2" };

  it("đọc đủ phòng, ngày và số khách", () => {
    expect(parseBookingQuery(params)).toEqual({
      roomSlug: "phong-ban-cong",
      checkIn: "2026-12-20",
      checkOut: "2026-12-22",
      guests: 2,
    });
  });

  it.each([
    { tra: "2026-12-20" },
    { tra: "2026-12-19" },
    { nhan: "2026-02-30" },
    { khach: "0" },
    { khach: "99" },
    { phong: undefined },
  ])("trả null khi tham số sai: %j", (override) => {
    expect(parseBookingQuery({ ...params, ...override })).toBeNull();
  });
});

describe("isBookingAllowed", () => {
  const query = { roomSlug: "a", checkIn: "2026-12-22", checkOut: "2026-12-24", guests: 2 };
  const room = { maxGuests: 3, bookedNights: ["2026-12-24"] };

  it("cho đặt khi nhận đúng ngày khách cũ trả", () => {
    expect(isBookingAllowed(query, { ...room, bookedNights: ["2026-12-21"] }, "2026-12-18")).toBe(
      true,
    );
    expect(isBookingAllowed(query, room, "2026-12-18")).toBe(true);
  });

  it("từ chối khi đè đêm kín, quá số khách hoặc ngày đã qua", () => {
    expect(isBookingAllowed({ ...query, checkOut: "2026-12-25" }, room, "2026-12-18")).toBe(false);
    expect(isBookingAllowed({ ...query, guests: 4 }, room, "2026-12-18")).toBe(false);
    expect(isBookingAllowed(query, room, "2026-12-23")).toBe(false);
  });
});
