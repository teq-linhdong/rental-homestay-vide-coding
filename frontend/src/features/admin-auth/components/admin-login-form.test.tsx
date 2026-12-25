import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminLoginForm } from "./admin-login-form";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const SESSION = "http://localhost:3000/api/v1/admin/session";

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminLoginForm />
    </QueryClientProvider>,
  );
}

async function fillAndSubmit(password = "mat-khau-dung") {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email"), "admin@example.com");
  await user.type(screen.getByLabelText("Mật khẩu"), password);
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
}

describe("AdminLoginForm", () => {
  it("chuyển sang danh sách đơn khi API trả 204", async () => {
    replace.mockClear();
    mockServer.use(http.post(SESSION, () => new HttpResponse(null, { status: 204 })));
    renderForm();

    await fillAndSubmit();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/don"));
  });

  it("báo sai thông tin khi API trả 401", async () => {
    mockServer.use(
      http.post(SESSION, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Unauthorized", status: 401 },
          { status: 401, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    renderForm();

    await fillAndSubmit("sai");

    expect(await screen.findByRole("alert")).toHaveTextContent("Email hoặc mật khẩu không đúng");
  });

  it("báo tài khoản đang khóa khi API trả 429", async () => {
    mockServer.use(
      http.post(SESSION, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Too Many Requests", status: 429 },
          { status: 429, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );
    renderForm();

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("tạm khóa");
  });

  it("báo không kết nối được khi mạng lỗi", async () => {
    mockServer.use(http.post(SESSION, () => HttpResponse.error()));
    renderForm();

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Không kết nối được máy chủ");
  });

  it("không gửi yêu cầu khi email sai định dạng", async () => {
    let called = false;
    mockServer.use(
      http.post(SESSION, () => {
        called = true;

        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "khong-phai-email");
    await user.type(screen.getByLabelText("Mật khẩu"), "mat-khau");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByText("Nhập đúng địa chỉ email")).toBeInTheDocument();
    expect(called).toBe(false);
  });
});
