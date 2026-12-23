import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getRoomQuote } from "./get-room-quote";

const QUOTE = "http://localhost:3000/api/v1/rooms/phong-ban-cong/quote";
const problem = (status: number) =>
  HttpResponse.json(
    { type: "about:blank", title: "error", status },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );

describe("getRoomQuote", () => {
  it("báo giá đơn theo đêm bằng tham số nhan và tra, trả tổng tiền của API", async () => {
    let query: URLSearchParams | undefined;
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          kind: "night",
          checkIn: "2026-12-24",
          checkOut: "2026-12-26",
          nights: 2,
          totalPrice: 900000,
          lines: [],
        });
      }),
    );

    const result = await getRoomQuote("phong-ban-cong", {
      kind: "night",
      checkIn: "2026-12-24",
      checkOut: "2026-12-26",
    });

    expect(query?.get("nhan")).toBe("2026-12-24");
    expect(query?.get("tra")).toBe("2026-12-26");
    expect(query?.has("kieu")).toBe(false);
    expect(result.status).toBe("ok");
    if (result.status === "ok") expect(result.quote).toMatchObject({ totalPrice: 900000 });
  });

  it("báo giá đơn theo giờ bằng kieu=gio, ngay, tu và so-gio", async () => {
    let query: URLSearchParams | undefined;
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          kind: "hour",
          date: "2026-12-24",
          startHour: 14,
          hours: 3,
          totalPrice: 258000,
        });
      }),
    );

    await getRoomQuote("phong-ban-cong", {
      kind: "hour",
      date: "2026-12-24",
      startHour: 14,
      hours: 3,
    });

    expect(query?.get("kieu")).toBe("gio");
    expect(query?.get("ngay")).toBe("2026-12-24");
    expect(query?.get("tu")).toBe("14");
    expect(query?.get("so-gio")).toBe("3");
  });

  it("trả booked khi API báo 409 (khoảng đã kín)", async () => {
    mockServer.use(http.get(QUOTE, () => problem(409)));

    await expect(
      getRoomQuote("phong-ban-cong", {
        kind: "night",
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
      }),
    ).resolves.toEqual({ status: "booked" });
  });

  it("trả invalid khi API báo 400 (khung giờ hoặc ngày sai)", async () => {
    mockServer.use(http.get(QUOTE, () => problem(400)));

    await expect(
      getRoomQuote("phong-ban-cong", { kind: "hour", date: "2026-12-24", startHour: 2, hours: 1 }),
    ).resolves.toEqual({ status: "invalid" });
  });

  it("trả error khi mạng lỗi, không tự tính giá", async () => {
    mockServer.use(http.get(QUOTE, () => HttpResponse.error()));

    await expect(
      getRoomQuote("phong-ban-cong", {
        kind: "night",
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
      }),
    ).resolves.toEqual({ status: "error" });
  });
});
