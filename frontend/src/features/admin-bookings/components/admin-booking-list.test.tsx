import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminBookingList } from "./admin-booking-list";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const LIST = "http://localhost:3000/api/v1/admin/bookings";
const BRANCHES = "http://localhost:3000/api/v1/branches";

function renderList(
  status?: "pending",
  branch?: string,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  render(
    <QueryClientProvider client={client}>
      <AdminBookingList search={{ branch, status, page: 1 }} />
    </QueryClientProvider>,
  );
}

describe("AdminBookingList", () => {
  it("lọc đơn theo cơ sở đang chọn trên URL", async () => {
    const requested = vi.fn();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(LIST, ({ request }) => {
        requested(new URL(request.url).searchParams.get("co-so"));
        return HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 });
      }),
    );
    renderList(undefined, "ho-tay");

    expect(await screen.findByText("Chưa có đơn nào trong mục này.")).toBeInTheDocument();
    await waitFor(() => expect(requested).toHaveBeenCalledWith("ho-tay"));
  });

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
    expect(screen.getByRole("cell", { name: "Khách A" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "P.201" })).toBeInTheDocument();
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

  it("không lỗi khi cache đã có danh sách cơ sở của màn phòng và giá", async () => {
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(LIST, () => HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 })),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // Màn phòng và giá lưu dưới key này một object, không phải mảng.
    client.setQueryData(["admin-branches"], { status: "ok", data: [] });
    renderList(undefined, undefined, client);

    expect(await screen.findByText("Chưa có đơn nào trong mục này.")).toBeInTheDocument();
  });
});
