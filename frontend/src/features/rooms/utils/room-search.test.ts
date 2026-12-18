import { describe, expect, it } from "vitest";

import { toRoomSearchQuery, validateRoomSearch } from "./room-search";

const today = "2026-12-18";

describe("validateRoomSearch", () => {
  it("cho phép bỏ trống cả hai ngày để xem mọi phòng", () => {
    expect(validateRoomSearch({ checkIn: "", checkOut: "", guests: "2" }, today)).toEqual({
      isValid: true,
      search: { checkIn: undefined, checkOut: undefined, guests: 2 },
    });
  });

  it("nhận khoảng ngày qua năm", () => {
    const result = validateRoomSearch(
      { checkIn: "2026-12-31", checkOut: "2027-01-02", guests: "3" },
      today,
    );
    expect(result).toEqual({
      isValid: true,
      search: { checkIn: "2026-12-31", checkOut: "2027-01-02", guests: 3 },
    });
  });

  it("cho nhận phòng ngay hôm nay", () => {
    const result = validateRoomSearch(
      { checkIn: today, checkOut: "2026-12-19", guests: "2" },
      today,
    );
    expect(result.isValid).toBe(true);
  });

  it("báo lỗi khi chỉ chọn một ngày", () => {
    expect(validateRoomSearch({ checkIn: "2026-12-20", checkOut: "", guests: "2" }, today)).toEqual(
      { isValid: false, errors: { checkOut: "Chọn ngày trả phòng" } },
    );
    expect(validateRoomSearch({ checkIn: "", checkOut: "2026-12-20", guests: "2" }, today)).toEqual(
      { isValid: false, errors: { checkIn: "Chọn ngày nhận phòng" } },
    );
  });

  it("báo lỗi khi ngày trả không sau ngày nhận", () => {
    const sameDay = validateRoomSearch(
      { checkIn: "2026-12-20", checkOut: "2026-12-20", guests: "2" },
      today,
    );
    expect(sameDay).toEqual({
      isValid: false,
      errors: { checkOut: "Ngày trả phòng phải sau ngày nhận phòng" },
    });
  });

  it("báo lỗi khi ngày nhận đã qua", () => {
    const result = validateRoomSearch(
      { checkIn: "2026-12-17", checkOut: "2026-12-19", guests: "2" },
      today,
    );
    expect(result).toEqual({ isValid: false, errors: { checkIn: "Ngày nhận phòng đã qua" } });
  });

  it("báo lỗi khi ngày không tồn tại", () => {
    const result = validateRoomSearch(
      { checkIn: "2027-02-30", checkOut: "2027-03-02", guests: "2" },
      today,
    );
    expect(result).toEqual({ isValid: false, errors: { checkIn: "Ngày nhận phòng không hợp lệ" } });
  });

  it("bỏ qua số khách ngoài khoảng cho phép", () => {
    const result = validateRoomSearch({ checkIn: "", checkOut: "", guests: "99" }, today);
    expect(result).toEqual({
      isValid: true,
      search: { checkIn: undefined, checkOut: undefined, guests: undefined },
    });
  });
});

describe("toRoomSearchQuery", () => {
  it("dùng tên tham số tiếng Việt trên URL", () => {
    expect(toRoomSearchQuery({ checkIn: "2026-12-20", checkOut: "2026-12-22", guests: 2 })).toBe(
      "nhan=2026-12-20&tra=2026-12-22&khach=2",
    );
  });

  it("bỏ tham số không có giá trị", () => {
    expect(toRoomSearchQuery({ guests: 2 })).toBe("khach=2");
    expect(toRoomSearchQuery({})).toBe("");
  });
});
