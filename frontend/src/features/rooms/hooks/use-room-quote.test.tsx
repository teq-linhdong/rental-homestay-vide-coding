import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { useRoomQuote } from "./use-room-quote";

const QUOTE = "http://localhost:3000/api/v1/rooms/phong-ban-cong/quote";
const request = { kind: "hour" as const, date: "2026-12-24", startHour: 14, hours: 3 };

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useRoomQuote", () => {
  it("chưa chọn đủ thì không gọi API và ở trạng thái chờ chọn", () => {
    const { result } = renderHook(() => useRoomQuote("phong-ban-cong", null), { wrapper });

    expect(result.current).toEqual({ status: "idle" });
  });

  it("có lựa chọn thì trả giá của API khi đã tải xong", async () => {
    mockServer.use(
      http.get(QUOTE, () =>
        HttpResponse.json({
          kind: "hour",
          date: "2026-12-24",
          startHour: 14,
          hours: 3,
          totalPrice: 258000,
        }),
      ),
    );

    const { result } = renderHook(() => useRoomQuote("phong-ban-cong", request), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    if (result.current.status === "ready") {
      expect(result.current.quote).toMatchObject({ totalPrice: 258000 });
    }
  });

  it("khoảng đã kín (409) thì ở trạng thái booked", async () => {
    mockServer.use(
      http.get(QUOTE, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Conflict", status: 409 },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    const { result } = renderHook(() => useRoomQuote("phong-ban-cong", request), { wrapper });

    await waitFor(() => expect(result.current.status).toBe("booked"));
  });
});
