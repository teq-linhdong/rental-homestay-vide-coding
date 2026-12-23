import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getRoom } from "./get-rooms";

const ROOM = "http://localhost:8080/api/v1/rooms/phong-ban-cong";

describe("getRoom", () => {
  it("trả về chi tiết phòng từ API", async () => {
    mockServer.use(
      http.get(ROOM, () => HttpResponse.json({ slug: "phong-ban-cong", code: "P.201" })),
    );

    await expect(getRoom("phong-ban-cong")).resolves.toMatchObject({ slug: "phong-ban-cong" });
  });

  it("trả null khi API báo 404, để trang báo không tìm thấy", async () => {
    mockServer.use(
      http.get(ROOM, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Not Found", status: 404 },
          { status: 404, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getRoom("phong-ban-cong")).resolves.toBeNull();
  });

  it("ném lỗi khi API trả 500, không hiện dữ liệu giả", async () => {
    mockServer.use(
      http.get(ROOM, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Internal Server Error", status: 500 },
          { status: 500, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getRoom("phong-ban-cong")).rejects.toThrow("Không lấy được chi tiết phòng");
  });
});
