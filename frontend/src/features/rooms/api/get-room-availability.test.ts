import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getRoomAvailability } from "./get-room-availability";

const AVAILABILITY = "http://localhost:8080/api/v1/rooms/phong-ban-cong/availability";

describe("getRoomAvailability", () => {
  it("gửi khoảng ngày theo tên tham số của hợp đồng và trả lịch kín", async () => {
    let query: URLSearchParams | undefined;
    mockServer.use(
      http.get(AVAILABILITY, ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          bookedNights: ["2026-12-26"],
          bookedHours: { "2026-12-27": [0, 1] },
        });
      }),
    );

    const result = await getRoomAvailability("phong-ban-cong", "2026-12-24", "2027-02-22");

    expect(query?.get("tu-ngay")).toBe("2026-12-24");
    expect(query?.get("den-ngay")).toBe("2027-02-22");
    expect(result).toEqual({
      bookedNights: ["2026-12-26"],
      bookedHours: { "2026-12-27": [0, 1] },
    });
  });

  it("ném lỗi khi API lỗi, không trả lịch rỗng", async () => {
    mockServer.use(
      http.get(AVAILABILITY, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Bad Request", status: 400 },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getRoomAvailability("phong-ban-cong", "2026-12-24", "2026-12-24")).rejects.toThrow(
      "Không lấy được lịch phòng",
    );
  });
});
