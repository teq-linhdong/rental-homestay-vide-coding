import { describe, expect, it } from "vitest";

import { bookingFormSchema, BOOKING_CODE_PATTERN } from "./booking-schema";

const valid = {
  name: "  Nguyễn Văn A ",
  phone: "0912 345 678",
  email: "",
  notes: "",
  hasAcceptedPolicy: true,
};

describe("bookingFormSchema", () => {
  it("chấp nhận thông tin hợp lệ, bỏ khoảng trắng ở tên và dấu cách ở số điện thoại", () => {
    const result = bookingFormSchema.parse(valid);
    expect(result.name).toBe("Nguyễn Văn A");
    expect(result.phone).toBe("0912345678");
  });

  it.each(["091234567", "1912345678", "09123456789", "abc"])(
    "báo lỗi số điện thoại %j",
    (phone) => {
      const result = bookingFormSchema.safeParse({ ...valid, phone });
      expect(result.error?.issues[0]?.message).toMatch(/10 chữ số/);
    },
  );

  it("email để trống thì hợp lệ, nhập sai thì báo lỗi", () => {
    expect(bookingFormSchema.safeParse({ ...valid, email: "" }).success).toBe(true);
    expect(bookingFormSchema.safeParse({ ...valid, email: "a@b.vn" }).success).toBe(true);
    expect(bookingFormSchema.safeParse({ ...valid, email: "abc" }).success).toBe(false);
  });

  it("bắt buộc họ tên và đồng ý chính sách", () => {
    const result = bookingFormSchema.safeParse({ ...valid, name: " ", hasAcceptedPolicy: false });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      "name",
      "hasAcceptedPolicy",
    ]);
  });
});

describe("BOOKING_CODE_PATTERN", () => {
  it("chỉ nhận mã dạng HH-XXXXXX", () => {
    expect(BOOKING_CODE_PATTERN.test("HH-7K2M9Q")).toBe(true);
    expect(BOOKING_CODE_PATTERN.test("hh-7k2m9q")).toBe(false);
    expect(BOOKING_CODE_PATTERN.test("HH-7K2M9")).toBe(false);
  });
});
