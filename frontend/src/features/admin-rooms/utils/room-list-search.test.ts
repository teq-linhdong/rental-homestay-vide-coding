import { describe, expect, it } from "vitest";

import { parseRoomListBranch, roomListHref } from "./room-list-search";

describe("parseRoomListBranch", () => {
  it("lấy slug cơ sở trên URL", () => {
    expect(parseRoomListBranch({ "co-so": "ho-tay" })).toBe("ho-tay");
  });

  it.each([undefined, "", "Hồ Tây", ["ho-tay", "hoan-kiem"]])("bỏ qua giá trị sai %j", (value) => {
    expect(parseRoomListBranch({ "co-so": value })).toBeUndefined();
  });
});

describe("roomListHref", () => {
  it("chỉ ghi cơ sở lên URL khi có lọc", () => {
    expect(roomListHref("ho-tay")).toBe("/admin/phong-va-gia?co-so=ho-tay");
    expect(roomListHref(undefined)).toBe("/admin/phong-va-gia");
  });
});
