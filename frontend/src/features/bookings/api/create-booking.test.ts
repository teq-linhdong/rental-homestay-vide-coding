import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import type { BookingRequest } from "@/features/bookings/types/booking";
import { mockServer } from "@/testing/mock-server";

import { createBooking } from "./create-booking";

const BOOKINGS = "http://localhost:8080/api/v1/bookings";

const request: BookingRequest = {
  roomSlug: "phong-ban-cong",
  stay: { kind: "night", checkIn: "2099-12-20", checkOut: "2099-12-22" },
  guests: 2,
  guest: { name: "Nguyễn Văn A", phone: "0912345678", email: "khach@example.com", notes: null },
  idempotencyKey: "khoa-kiem-tra-0001",
};

const problem = (status: number) =>
  HttpResponse.json(
    { type: "about:blank", title: "error", status },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );

describe("createBooking", () => {
  it("gửi đơn và trả mã đơn khi API nhận (201)", async () => {
    let body: unknown;
    mockServer.use(
      http.post(BOOKINGS, async ({ request: incoming }) => {
        body = await incoming.json();
        return HttpResponse.json({ code: "HH-K7P2QM", status: "pending" }, { status: 201 });
      }),
    );

    await expect(createBooking(request)).resolves.toEqual({ status: "created", code: "HH-K7P2QM" });
    expect(body).toMatchObject({
      roomSlug: "phong-ban-cong",
      idempotencyKey: request.idempotencyKey,
    });
  });

  it("báo phòng đã kín khi API trả 409", async () => {
    mockServer.use(http.post(BOOKINGS, () => problem(409)));

    await expect(createBooking(request)).resolves.toEqual({ status: "room-unavailable" });
  });

  it("báo chung khi API trả lỗi khác (400, 429)", async () => {
    mockServer.use(http.post(BOOKINGS, () => problem(429)));

    await expect(createBooking(request)).resolves.toEqual({ status: "failed" });
  });

  it("ném lỗi khi mất mạng, để form báo lỗi chung", async () => {
    mockServer.use(http.post(BOOKINGS, () => HttpResponse.error()));

    await expect(createBooking(request)).rejects.toThrow();
  });
});
