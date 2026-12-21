import { describe, expect, it } from "vitest";

import { pageItems } from "@/features/rooms/utils/pagination";

describe("pageItems", () => {
  it("hiện hết khi ít trang", () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
    expect(pageItems(2, 1)).toEqual([1]);
  });

  it("rút gọn bằng dấu gap khi nhiều trang", () => {
    expect(pageItems(1, 10)).toEqual([1, 2, "gap", 10]);
    expect(pageItems(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
    expect(pageItems(10, 10)).toEqual([1, "gap", 9, 10]);
  });

  it("hiện luôn trang khi chỗ hở chỉ một trang", () => {
    expect(pageItems(4, 10)).toEqual([1, 2, 3, 4, 5, "gap", 10]);
  });
});
