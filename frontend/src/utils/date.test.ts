import { describe, expect, it } from "vitest";

import { parseIsoDate, todayInVietnam } from "./date";

describe("todayInVietnam", () => {
  it("lấy ngày theo giờ Việt Nam, kể cả khi giờ UTC còn ở ngày hôm trước", () => {
    // 17:30 UTC ngày 31/12 là 00:30 ngày 01/01 ở Việt Nam.
    expect(todayInVietnam(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
    expect(todayInVietnam(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31");
  });
});

describe("parseIsoDate", () => {
  it("đọc ngày hợp lệ, kể cả 29/02 năm nhuận", () => {
    expect(parseIsoDate("2026-12-05")?.format("DD/MM/YYYY")).toBe("05/12/2026");
    expect(parseIsoDate("2028-02-29")?.format("DD/MM/YYYY")).toBe("29/02/2028");
  });

  it.each(["2027-02-30", "2027-02-29", "2026-13-01", "2026-1-5", "05/12/2026", ""])(
    "trả null với %j",
    (value) => {
      expect(parseIsoDate(value)).toBeNull();
    },
  );
});
