import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { MobileTabBar } from "./mobile-tab-bar";

const pathname = vi.hoisted(() => ({ current: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

beforeEach(() => {
  pathname.current = "/";
});

it("đánh dấu mục của trang đang xem", () => {
  pathname.current = "/phong";
  render(<MobileTabBar />);

  const nav = screen.getByRole("navigation", { name: "Điều hướng nhanh" });
  expect(nav).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Phòng" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current");
  expect(screen.getByRole("link", { name: "Tìm phòng" })).not.toHaveAttribute("aria-current");
});

it.each(["/phong/phong-201", "/dat-phong", "/dat-phong/da-gui/HH-1"])(
  "ẩn ở %s vì trang đó có thanh đặt phòng riêng",
  (path) => {
    pathname.current = path;
    render(<MobileTabBar />);

    expect(screen.queryByRole("navigation", { name: "Điều hướng nhanh" })).not.toBeInTheDocument();
  },
);
