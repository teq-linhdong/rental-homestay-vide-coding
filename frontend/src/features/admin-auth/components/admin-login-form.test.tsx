import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminLoginForm } from "./admin-login-form";

const SESSION = "http://localhost:3000/api/v1/admin/session";

async function fillAndSubmit(password = "mat-khau-dung") {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email"), "admin@example.com");
  await user.type(screen.getByLabelText("Mật khẩu"), password);
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
}

describe("AdminLoginForm", () => {
  it("báo đăng nhập thành công khi API trả 204", async () => {
    mockServer.use(http.post(SESSION, () => new HttpResponse(null, { status: 204 })));
    render(<AdminLoginForm />);

    await fillAndSubmit();

    expect(await screen.findByRole("status")).toHaveTextContent("Đăng nhập thành công");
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
    render(<AdminLoginForm />);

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
    render(<AdminLoginForm />);

    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("tạm khóa");
  });

  it("báo không kết nối được khi mạng lỗi", async () => {
    mockServer.use(http.post(SESSION, () => HttpResponse.error()));
    render(<AdminLoginForm />);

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
    render(<AdminLoginForm />);

    await user.type(screen.getByLabelText("Email"), "khong-phai-email");
    await user.type(screen.getByLabelText("Mật khẩu"), "mat-khau");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByText("Nhập đúng địa chỉ email")).toBeInTheDocument();
    expect(called).toBe(false);
  });
});
