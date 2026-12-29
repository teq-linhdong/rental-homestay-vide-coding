import { describe, expect, it } from "vitest";

import { isBookingAllowed, parseBookingQuery, toBookingHref, type BookingQuery } from "./room-stay";

describe("toBookingHref", () => {
  it("ghi phòng, ngày và số khách lên URL", () => {
    expect(
      toBookingHref(
        "phong-ban-cong",
        { kind: "night", range: { from: "2026-12-20", to: "2026-12-22" } },
        2,
      ),
    ).toBe("/dat-phong?phong=phong-ban-cong&nhan=2026-12-20&tra=2026-12-22&khach=2");
  });

  it("bỏ ngày khi khách chưa chọn", () => {
    expect(
      toBookingHref(
        "phong-ban-cong",
        { kind: "night", range: { from: undefined, to: undefined } },
        1,
      ),
    ).toBe("/dat-phong?phong=phong-ban-cong&khach=1");
  });
});

describe("parseBookingQuery", () => {
  const params = { phong: "phong-ban-cong", nhan: "2026-12-20", tra: "2026-12-22", khach: "2" };

  it("đọc đủ phòng, ngày và số khách", () => {
    expect(parseBookingQuery(params)).toEqual({
      roomSlug: "phong-ban-cong",
      guests: 2,
      stay: { kind: "night", checkIn: "2026-12-20", checkOut: "2026-12-22" },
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
  const query: BookingQuery = {
    roomSlug: "a",
    guests: 2,
    stay: { kind: "night", checkIn: "2026-12-22", checkOut: "2026-12-24" },
  };
  const hourly = { openHour: 8, closeHour: 22, minHours: 2 };
  const room = { maxGuests: 3, bookedNights: ["2026-12-24"], hourly, bookedHours: {} };
  const allowed = (q: BookingQuery, r = room, today = "2026-12-18") =>
    isBookingAllowed(q, r, today, 9);

  it("cho đặt khi nhận đúng ngày khách cũ trả", () => {
    expect(allowed(query, { ...room, bookedNights: ["2026-12-21"] })).toBe(true);
    expect(allowed(query)).toBe(true);
  });

  it("từ chối khi đè đêm kín, quá số khách hoặc ngày đã qua", () => {
    const longer: BookingQuery = {
      ...query,
      stay: { kind: "night", checkIn: "2026-12-22", checkOut: "2026-12-25" },
    };
    expect(allowed(longer)).toBe(false);
    expect(allowed({ ...query, guests: 4 })).toBe(false);
    expect(allowed(query, room, "2026-12-23")).toBe(false);
  });

  describe("theo giờ", () => {
    const hourQuery = (startHour: number, hours: number, date = "2026-12-22"): BookingQuery => ({
      roomSlug: "a",
      guests: 2,
      stay: { kind: "hour", date, startHour, hours },
    });
    const busy = { ...room, bookedHours: { "2026-12-22": [10, 11] } };

    it("cho đặt khung giờ trống và kết thúc đúng giờ đóng cửa", () => {
      expect(allowed(hourQuery(12, 3), busy)).toBe(true);
      expect(allowed(hourQuery(20, 2), busy)).toBe(true);
    });

    it("cho đặt ngay sau giờ khách trước kết thúc", () => {
      expect(allowed(hourQuery(8, 2), busy)).toBe(true);
      expect(allowed(hourQuery(12, 2), busy)).toBe(true);
    });

    it.each([
      ["đè giờ đã kín", hourQuery(9, 2)],
      ["ít hơn số giờ tối thiểu", hourQuery(12, 1)],
      ["quá giờ đóng cửa", hourQuery(21, 2)],
      ["trước giờ mở cửa", hourQuery(7, 2)],
    ])("từ chối khung giờ %s", (_, q) => {
      expect(allowed(q, busy)).toBe(false);
    });

    it("từ chối giờ bắt đầu đã qua trong hôm nay", () => {
      expect(isBookingAllowed(hourQuery(9, 2, "2026-12-18"), room, "2026-12-18", 9)).toBe(false);
      expect(isBookingAllowed(hourQuery(10, 2, "2026-12-18"), room, "2026-12-18", 9)).toBe(true);
    });
  });
});

describe("parseBookingQuery theo giờ", () => {
  const params = {
    phong: "phong-ban-cong",
    kieu: "gio",
    ngay: "2026-12-20",
    tu: "14",
    "so-gio": "3",
    khach: "2",
  };

  it("đọc đủ ngày, giờ bắt đầu và số giờ", () => {
    expect(parseBookingQuery(params)).toEqual({
      roomSlug: "phong-ban-cong",
      guests: 2,
      stay: { kind: "hour", date: "2026-12-20", startHour: 14, hours: 3 },
    });
  });

  it.each([{ ngay: "2026-02-30" }, { tu: "24" }, { "so-gio": "1" }, { tu: undefined }])(
    "trả null khi tham số sai: %j",
    (override) => {
      expect(parseBookingQuery({ ...params, ...override })).toBeNull();
    },
  );

  it("href theo giờ ghi ngày, giờ bắt đầu và số giờ lên URL", () => {
    const href = toBookingHref(
      "phong-ban-cong",
      { kind: "hour", slot: { date: "2026-12-20", startHour: 14, hours: 3 } },
      2,
    );
    expect(href).toBe(
      "/dat-phong?phong=phong-ban-cong&kieu=gio&ngay=2026-12-20&tu=14&so-gio=3&khach=2",
    );
  });
});

describe("combo trên URL đặt phòng", () => {
  const room = {
    maxGuests: 2,
    bookedNights: [],
    hourly: { openHour: 8, closeHour: 22, minHours: 2 },
    bookedHours: { "2026-12-21": [8] },
  };

  it("href combo theo giờ ghi combo, đọc lại ra cùng lựa chọn", () => {
    const href = toBookingHref(
      "phong-ban-cong",
      { kind: "hour", slot: { date: "2026-12-20", startHour: 14, hours: 4 }, combo: "2h" },
      2,
    );
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(parseBookingQuery(params)).toMatchObject({
      combo: "2h",
      stay: { kind: "hour", date: "2026-12-20", startHour: 14, hours: 4 },
    });
  });

  it("combo đêm: chặn khi sáng hôm sau đã kín hoặc đã qua 21:00 hôm nay", () => {
    const query = (date: string) =>
      parseBookingQuery({ phong: "phong-ban-cong", kieu: "qua-dem", ngay: date, khach: "2" });
    const free = query("2026-12-19");
    const taken = query("2026-12-20");
    if (!free || !taken) throw new Error("không đọc được URL");

    expect(isBookingAllowed(free, room, "2026-12-19", 10)).toBe(true);
    expect(isBookingAllowed(free, room, "2026-12-19", 21)).toBe(false);
    expect(isBookingAllowed(taken, room, "2026-12-19", 10)).toBe(false);
  });
});
