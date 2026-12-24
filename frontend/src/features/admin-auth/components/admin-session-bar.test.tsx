import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminSessionBar } from "./admin-session-bar";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const ORIGIN = "http://localhost:3000";

function renderBar() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AdminSessionBar />
    </QueryClientProvider>,
  );
}

describe("AdminSessionBar", () => {
  it("hiện email admin đang đăng nhập", async () => {
    mockServer.use(
      http.get(`${ORIGIN}/api/v1/admin/me`, () =>
        HttpResponse.json({ email: "quan-tri@example.com" }),
      ),
    );
    renderBar();

    expect(await screen.findByText("quan-tri@example.com")).toBeInTheDocument();
  });

  it("đăng xuất rồi chuyển về trang đăng nhập", async () => {
    const logout = vi.fn(({ request }: { request: Request }) => {
      // Thiếu header này API trả 415 và đăng xuất không thành công.
      expect(request.headers.get("content-type")).toBe("application/json");
      return new HttpResponse(null, { status: 204 });
    });
    mockServer.use(
      http.get(`${ORIGIN}/api/v1/admin/me`, () =>
        HttpResponse.json({ email: "quan-tri@example.com" }),
      ),
      http.delete(`${ORIGIN}/api/v1/admin/session`, logout),
    );
    renderBar();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Đăng xuất" }));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/dang-nhap"));
    expect(logout).toHaveBeenCalledOnce();
  });

  it("báo lỗi và ở lại khi đăng xuất thất bại", async () => {
    mockServer.use(
      http.get(`${ORIGIN}/api/v1/admin/me`, () =>
        HttpResponse.json({ email: "quan-tri@example.com" }),
      ),
      http.delete(`${ORIGIN}/api/v1/admin/session`, () => HttpResponse.json({}, { status: 500 })),
    );
    renderBar();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Đăng xuất" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Không đăng xuất được");
  });
});
