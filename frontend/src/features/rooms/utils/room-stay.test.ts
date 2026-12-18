import { describe, expect, it } from "vitest";

import { toBookingHref } from "./room-stay";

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
