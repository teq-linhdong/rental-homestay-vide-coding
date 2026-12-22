import { describe, expect, it } from "vitest";

import { toTelHref } from "./tel-href";

describe("toTelHref", () => {
  it("bỏ khoảng trắng để link gọi điện hợp lệ", () => {
    expect(toTelHref("0900 000 000")).toBe("tel:0900000000");
  });

  it("giữ dấu + của số quốc tế và bỏ khoảng trắng", () => {
    expect(toTelHref("+84 900 000 000")).toBe("tel:+84900000000");
  });

  it("bỏ dấu gạch nối và dấu chấm", () => {
    expect(toTelHref("090-000.0000")).toBe("tel:0900000000");
  });
});
