import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getAllRoomSlugs, getAmenities, getBranches } from "./get-rooms";

const API = "http://localhost:8080/api/v1";

const room = (slug: string) => ({ slug });

describe("getBranches và getAmenities", () => {
  it("trả các cơ sở từ API theo đúng thứ tự", async () => {
    mockServer.use(
      http.get(`${API}/branches`, () =>
        HttpResponse.json([
          { slug: "ho-tay", name: "Hồ Tây" },
          { slug: "hoan-kiem", name: "Hoàn Kiếm" },
        ]),
      ),
    );

    const branches = await getBranches();
    expect(branches.map((branch) => branch.slug)).toEqual(["ho-tay", "hoan-kiem"]);
  });

  it("ném lỗi khi API tiện nghi lỗi, không trả danh sách giả", async () => {
    mockServer.use(
      http.get(`${API}/amenities`, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Internal Server Error", status: 500 },
          { status: 500, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getAmenities()).rejects.toThrow("Không lấy được danh sách tiện nghi");
  });
});

describe("getAllRoomSlugs", () => {
  it("đi qua mọi trang của danh sách phòng, không lấy thiếu", async () => {
    const pages: Record<string, { items: { slug: string }[]; pageSize: number; total: number }> = {
      "1": { items: [room("a"), room("b")], pageSize: 2, total: 3 },
      "2": { items: [room("c")], pageSize: 2, total: 3 },
    };
    mockServer.use(
      http.get(`${API}/rooms`, ({ request }) => {
        const page = new URL(request.url).searchParams.get("trang") ?? "1";
        return HttpResponse.json(pages[page]);
      }),
    );

    await expect(getAllRoomSlugs()).resolves.toEqual(["a", "b", "c"]);
  });

  it("dừng khi trang rỗng, không lặp vô hạn nếu pageSize bằng 0", async () => {
    mockServer.use(
      http.get(`${API}/rooms`, () => HttpResponse.json({ items: [], pageSize: 0, total: 5 })),
    );

    await expect(getAllRoomSlugs()).resolves.toEqual([]);
  });
});
