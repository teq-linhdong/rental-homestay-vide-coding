import { describe, expect, it } from "vitest";

import type { RoomDetail } from "@/features/rooms/types/room";

import { buildRoomStructuredData } from "./structured-data";

const room = {
  slug: "phong-ban-cong",
  code: "P.201",
  name: "Phòng Ban Công",
  maxGuests: 2,
  areaM2: null,
  nightlyPriceFrom: 450_000,
  branch: { name: "Hồ Tây", address: "[Số nhà], Tây Hồ" },
} as RoomDetail;

describe("buildRoomStructuredData", () => {
  const [hotelRoom, breadcrumb] = buildRoomStructuredData(room, "https://happyhome.vn")["@graph"];

  it("giá là số nguyên đồng và có đường dẫn tuyệt đối", () => {
    expect(hotelRoom).toMatchObject({
      url: "https://happyhome.vn/phong/phong-ban-cong",
      offers: { price: 450_000, priceCurrency: "VND" },
    });
  });

  it("bỏ diện tích khi chưa có số liệu", () => {
    expect(hotelRoom).not.toHaveProperty("floorSize");
  });

  it("breadcrumb đi từ trang chủ đến phòng", () => {
    expect(breadcrumb?.itemListElement?.map((item) => item.position)).toEqual([1, 2, 3]);
  });
});
