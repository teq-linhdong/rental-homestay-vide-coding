import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getFeaturedRooms } from "./get-featured-rooms";

const FEATURED = "http://localhost:8080/api/v1/featured-rooms";

const room = {
  slug: "phong-ban-cong",
  code: "P.201",
  branch: { slug: "ho-tay", name: "Hồ Tây", district: "Tây Hồ" },
  name: "Phòng Ban Công",
  maxGuests: 2,
  areaM2: 25,
  amenities: [{ slug: "ban-cong", label: "Ban công" }],
  nightlyPriceFrom: 450000,
  hourlyPriceFrom: 160000,
  coverImage: null,
};

describe("getFeaturedRooms", () => {
  it("trả về danh sách phòng từ API, giữ nguyên thứ tự", async () => {
    mockServer.use(http.get(FEATURED, () => HttpResponse.json([room])));

    await expect(getFeaturedRooms()).resolves.toEqual([room]);
  });

  it("ném lỗi khi API trả về lỗi, để error.tsx hiển thị", async () => {
    mockServer.use(
      http.get(FEATURED, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Internal Server Error", status: 500 },
          { status: 500, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getFeaturedRooms()).rejects.toThrow("Không lấy được danh sách phòng nổi bật");
  });

  it("ném lỗi khi mạng lỗi", async () => {
    mockServer.use(http.get(FEATURED, () => HttpResponse.error()));

    await expect(getFeaturedRooms()).rejects.toThrow();
  });
});
