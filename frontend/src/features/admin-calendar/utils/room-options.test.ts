import { describe, expect, it } from "vitest";

import { roomOptionsFor, type RoomOption } from "./room-options";

const OPTIONS: RoomOption[] = [
  { slug: "phong-ban-cong", name: "P.201 Ban Công", branchSlug: "ho-tay" },
  { slug: "phong-gia-dinh", name: "P.301 Gia Đình", branchSlug: "hoan-kiem" },
];

describe("roomOptionsFor", () => {
  it("chỉ trả phòng của cơ sở đã chọn", () => {
    expect(roomOptionsFor(OPTIONS, "hoan-kiem")).toEqual([OPTIONS[1]]);
  });

  it("trả mọi phòng khi chưa chọn cơ sở", () => {
    expect(roomOptionsFor(OPTIONS, "")).toEqual(OPTIONS);
  });
});
