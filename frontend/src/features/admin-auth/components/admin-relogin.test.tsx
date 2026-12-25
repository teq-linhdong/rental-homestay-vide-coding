import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminLoginForm } from "./admin-login-form";
import { AdminSessionBar } from "./admin-session-bar";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const ORIGIN = "http://localhost:3000";

describe("đăng xuất rồi đăng nhập lại", () => {
  it("không bị đá về trang đăng nhập vì kết quả 401 còn trong cache", async () => {
    let hasSession = true;
    let unauthorizedCalls = 0;
    mockServer.use(
      http.get(`${ORIGIN}/api/v1/admin/me`, () => {
        if (hasSession) return HttpResponse.json({ email: "quan-tri@example.com" });
        unauthorizedCalls += 1;
        return HttpResponse.json({}, { status: 401 });
      }),
      http.delete(`${ORIGIN}/api/v1/admin/session`, () => {
        hasSession = false;
        return new HttpResponse(null, { status: 204 });
      }),
      http.post(`${ORIGIN}/api/v1/admin/session`, () => {
        hasSession = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    // Cùng staleTime với app (`lib/react-query`): dữ liệu còn "tươi" thì không gọi lại API.
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const user = userEvent.setup();

    const panel = render(<AdminSessionBar />, { wrapper });
    await screen.findByText("quan-tri@example.com");
    await user.click(screen.getByRole("button", { name: "Đăng xuất" }));
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/dang-nhap"));
    // Khung quản trị còn gắn thêm một lúc trước khi router chuyển trang, nên query gọi lại và nhận 401.
    await vi.waitFor(() => expect(unauthorizedCalls).toBeGreaterThan(0));
    panel.unmount();

    const loginPage = render(<AdminLoginForm />, { wrapper });
    await user.type(screen.getByLabelText("Email"), "quan-tri@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "mat-khau-dung");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/don"));
    loginPage.unmount();

    replace.mockClear();
    render(<AdminSessionBar />, { wrapper });

    expect(await screen.findByText("quan-tri@example.com")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalledWith("/admin/dang-nhap");
  });
});
