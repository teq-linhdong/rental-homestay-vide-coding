import { describe, expect, it } from "vitest";

import { comboForHours, offeredHourCombos } from "@/utils/combo";

describe("offeredHourCombos", () => {
  it("chỉ lấy gói giờ phòng bán, từ ngắn đến dài", () => {
    const prices = {
      twoHours: null,
      threeHours: 610000,
      fourHours: null,
      sixHours: 870000,
      sevenHours: null,
      overnight: 920000,
    };

    expect(offeredHourCombos(prices)).toEqual(["3h", "6h"]);
  });
});

describe("comboForHours", () => {
  it.each([
    { hours: 2, want: "3h" },
    { hours: 5, want: "3h" },
    { hours: 8, want: "6h" },
  ])("phòng bán 3h và 6h, thuê $hours giờ thì chọn $want", ({ hours, want }) => {
    expect(comboForHours(10, hours, ["3h", "6h"])).toBe(want);
  });

  it("bỏ combo 7h khi khung giờ ra ngoài 10:00 – 21:00", () => {
    expect(comboForHours(15, 7)).toBe("4h");
    expect(comboForHours(10, 7)).toBe("7h");
  });
});
