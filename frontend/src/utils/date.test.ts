import { expect, it } from "vitest";

import { todayInVietnam } from "./date";

it("lấy ngày theo giờ Việt Nam, kể cả khi giờ UTC còn ở ngày hôm trước", () => {
  // 17:30 UTC ngày 31/12 là 00:30 ngày 01/01 ở Việt Nam.
  expect(todayInVietnam(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
  expect(todayInVietnam(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31");
});
