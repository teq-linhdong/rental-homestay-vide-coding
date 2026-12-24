import { describe, expect, it } from "vitest";

import { bookingListHref, parseBookingListSearch } from "./booking-list-search";

describe("parseBookingListSearch", () => {
  it("đọc trạng thái và trang hợp lệ từ URL", () => {
    expect(parseBookingListSearch({ trangthai: "pending", trang: "3" })).toEqual({
      status: "pending",
      page: 3,
    });
  });

  it("bỏ qua trạng thái lạ và trang không phải số dương", () => {
    expect(parseBookingListSearch({ trangthai: "da-xoa", trang: "abc" })).toEqual({
      status: undefined,
      page: 1,
    });
    expect(parseBookingListSearch({ trang: "0" })).toEqual({ status: undefined, page: 1 });
  });

  it("mặc định là tất cả, trang 1 khi URL trống", () => {
    expect(parseBookingListSearch({})).toEqual({ status: undefined, page: 1 });
  });
});

describe("bookingListHref", () => {
  it("không ghi tham số mặc định lên URL", () => {
    expect(bookingListHref({ page: 1 })).toBe("/admin/don");
  });

  it("ghi trạng thái và trang khi khác mặc định", () => {
    expect(bookingListHref({ status: "confirmed", page: 2 })).toBe(
      "/admin/don?trangthai=confirmed&trang=2",
    );
  });
});
