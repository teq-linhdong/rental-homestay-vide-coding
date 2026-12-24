import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminBookingList } from "./admin-booking-list";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const LIST = "http://localhost:3000/api/v1/admin/bookings";

function renderList(status?: "pending") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminBookingList search={{ status, page: 1 }} />
    </QueryClientProvider>,
  );
}

describe("AdminBookingList", () => {
  it("hiện đơn kèm mã, khách, phòng và đánh dấu tab đang chọn", async () => {
    mockServer.use(
      http.get(LIST, () =>
        HttpResponse.json({
          items: [
            {
              code: "HH-7K2Q",
              status: "pending",
              roomName: "P.201",
              stay: { kind: "night", checkIn: "2026-01-26", checkOut: "2026-01-28" },
              customerName: "Khách A",
              createdAt: "2026-01-26T02:12:00Z",
            },
          ],
          page: 1,
          pageSize: 20,
          total: 1,
        }),
      ),
    );
    renderList("pending");

    expect(await screen.findByText("HH-7K2Q")).toBeInTheDocument();
    expect(screen.getByText("Khách A · P.201")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chờ duyệt" })).toHaveAttribute("aria-current", "page");
  });

  it("chuyển về trang đăng nhập khi API trả 401", async () => {
    mockServer.use(
      http.get(LIST, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Lỗi", status: 401 },
          { status: 401, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    renderList();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/dang-nhap"));
  });
});
