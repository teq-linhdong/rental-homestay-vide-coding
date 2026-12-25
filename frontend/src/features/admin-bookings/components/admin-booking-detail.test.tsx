import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { mockServer } from "@/testing/mock-server";

import { AdminBookingDetail } from "./admin-booking-detail";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const ORDER = `http://localhost:3000/api/v1/admin/bookings/HH-7K2Q`;

const PENDING_DETAIL = {
  code: "HH-7K2Q",
  status: "pending",
  branchName: "Hồ Tây",
  roomName: "P.201",
  stay: { kind: "night", checkIn: "2026-01-26", checkOut: "2026-01-28" },
  guests: 2,
  totalPrice: 900000,
  customer: { name: "Khách A", phone: "0900000000", email: "", notes: null },
  lines: [
    { stayDate: "2026-01-26", amount: 450000 },
    { stayDate: "2026-01-27", amount: 450000 },
  ],
  holdExpiresAt: "2026-01-26T14:12:00Z",
  createdAt: "2026-01-26T02:12:00Z",
  updatedAt: "2026-01-26T02:12:00Z",
};

const problem = (status: number) =>
  HttpResponse.json(
    { type: "about:blank", title: "Lỗi", status },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );

function renderDetail() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AdminBookingDetail code="HH-7K2Q" />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  replace.mockClear();
  mockServer.use(
    http.get(ORDER, () => HttpResponse.json(PENDING_DETAIL)),
    http.get(`${ORDER}/history`, () => HttpResponse.json([])),
  );
});

describe("AdminBookingDetail", () => {
  it("hiện đúng nút theo trạng thái và cập nhật khi xác nhận thành công", async () => {
    mockServer.use(
      http.post(`${ORDER}/confirm`, () =>
        HttpResponse.json({ ...PENDING_DETAIL, status: "confirmed" }),
      ),
    );
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Xác nhận đơn" }));

    expect(await screen.findByText("Đã xác nhận")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Xác nhận đơn" })).not.toBeInTheDocument();
  });

  it("không gửi yêu cầu từ chối khi chưa nhập lý do", async () => {
    const reject = vi.fn(() => HttpResponse.json({ ...PENDING_DETAIL, status: "rejected" }));
    mockServer.use(http.post(`${ORDER}/reject`, reject));
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Từ chối" }));
    await user.click(screen.getByRole("button", { name: "Xác nhận từ chối" }));

    expect(await screen.findByText("Nhập lý do.")).toBeInTheDocument();
    expect(reject).not.toHaveBeenCalled();
  });

  it("báo toast thành công khi xác nhận đơn xong", async () => {
    mockServer.use(
      http.post(`${ORDER}/confirm`, () =>
        HttpResponse.json({ ...PENDING_DETAIL, status: "confirmed" }),
      ),
    );
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Xác nhận đơn" }));

    expect(await screen.findByText("Đã xác nhận đơn HH-7K2Q.")).toBeInTheDocument();
  });

  it("báo toast lỗi khi API trả 409", async () => {
    mockServer.use(http.post(`${ORDER}/confirm`, () => problem(409)));
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Xác nhận đơn" }));

    expect(await screen.findByText(/Đơn đã đổi trạng thái/)).toBeInTheDocument();
  });

  it("báo toast lỗi khi máy chủ lỗi hoặc mất mạng", async () => {
    mockServer.use(
      http.get(ORDER, () =>
        HttpResponse.json({ ...PENDING_DETAIL, status: "confirmed", holdExpiresAt: null }),
      ),
      http.post(`${ORDER}/complete`, () => HttpResponse.error()),
    );
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Đánh dấu hoàn thành" }));

    expect(
      await screen.findByText("Không thực hiện được thao tác. Thử lại sau."),
    ).toBeInTheDocument();
  });

  it("hiện giá từng đêm đã chốt và tổng", async () => {
    renderDetail();

    expect(await screen.findByText("26/01/2026 · đêm")).toBeInTheDocument();
    expect(screen.getByText("27/01/2026 · đêm")).toBeInTheDocument();
    expect(screen.getAllByText("900.000đ").length).toBeGreaterThan(0);
  });

  it("ghi rõ lý do sẽ gửi cho khách khi từ chối", async () => {
    renderDetail();
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Từ chối" }));

    expect(screen.getByText("Lý do sẽ gửi cho khách qua email.")).toBeInTheDocument();
  });

  it("chuyển về trang đăng nhập khi phiên quản trị đã hết hạn", async () => {
    mockServer.use(http.get(ORDER, () => problem(401)));
    renderDetail();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/dang-nhap"));
  });
});
