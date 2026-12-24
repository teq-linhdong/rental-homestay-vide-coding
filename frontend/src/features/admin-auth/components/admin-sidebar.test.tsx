import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AdminSidebar } from "./admin-sidebar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/don",
}));

vi.mock("@/features/admin-auth/components/admin-session-bar", () => ({
  AdminSessionBar: () => <p>phiên đăng nhập</p>,
}));

describe("AdminSidebar", () => {
  it("mở sẵn với tên mục hiện đầy đủ, và thu gọn được", async () => {
    const user = userEvent.setup();
    render(<AdminSidebar />);

    const toggle = screen.getByRole("button", { name: "Thu gọn thanh bên" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Happy Home")).toBeVisible();
    expect(screen.getByText("Lịch phòng")).not.toHaveClass("sr-only");

    await user.click(toggle);

    expect(screen.getByRole("button", { name: "Mở thanh bên" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByText("Happy Home")).not.toBeInTheDocument();
    expect(screen.getByText("Lịch phòng")).toHaveClass("sr-only");
    expect(screen.getByRole("link", { name: "Lịch phòng" })).toHaveAttribute("href", "/admin/lich");
  });

  it("mở lại thanh bên thì tên mục hiện trở lại", async () => {
    const user = userEvent.setup();
    render(<AdminSidebar />);

    await user.click(screen.getByRole("button", { name: "Thu gọn thanh bên" }));
    await user.click(screen.getByRole("button", { name: "Mở thanh bên" }));

    expect(screen.getByText("Đơn đặt phòng")).not.toHaveClass("sr-only");
    expect(screen.getByText("Happy Home")).toBeVisible();
  });
});
