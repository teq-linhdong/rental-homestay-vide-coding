import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { getReadiness } from "./get-readiness";

const READYZ = "http://localhost:8080/readyz";

describe("getReadiness", () => {
  it("báo sẵn sàng khi API trả về 200", async () => {
    mockServer.use(http.get(READYZ, () => HttpResponse.json({ status: "ok" })));

    await expect(getReadiness()).resolves.toBe("ready");
  });

  it("báo lỗi database khi API trả về 503", async () => {
    mockServer.use(
      http.get(READYZ, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Service Unavailable", status: 503 },
          { status: 503, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(getReadiness()).resolves.toBe("database-unavailable");
  });

  it("báo không kết nối được khi mạng lỗi", async () => {
    mockServer.use(http.get(READYZ, () => HttpResponse.error()));

    await expect(getReadiness()).resolves.toBe("api-unreachable");
  });
});
