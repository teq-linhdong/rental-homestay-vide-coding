import { describe, expect, it } from "vitest";

import { calendarHref, parseCalendarSearch } from "./calendar-search";

describe("parseCalendarSearch", () => {
  it("đọc bộ lọc trạng thái, bỏ giá trị lạ và giá trị lặp", () => {
    const search = parseCalendarSearch({ "trang-thai": "trong,la,cho-duyet,trong" });

    expect(search.statuses).toEqual(["cho-duyet", "trong"]);
  });

  it("không có bộ lọc thì trả danh sách rỗng", () => {
    expect(parseCalendarSearch({}).statuses).toEqual([]);
    expect(parseCalendarSearch({ "trang-thai": ["trong", "da-khoa"] }).statuses).toEqual([]);
  });
});

describe("calendarHref", () => {
  it("ghi cơ sở, tuần và bộ lọc lên URL", () => {
    expect(
      calendarHref({ branch: "ho-tay", week: "2027-01-04", statuses: ["cho-duyet", "trong"] }),
    ).toBe("/admin/lich?co-so=ho-tay&tuan=2027-01-04&trang-thai=cho-duyet%2Ctrong");
  });

  it("bộ lọc rỗng thì không ghi lên URL", () => {
    expect(calendarHref({ statuses: [] })).toBe("/admin/lich");
  });
});
