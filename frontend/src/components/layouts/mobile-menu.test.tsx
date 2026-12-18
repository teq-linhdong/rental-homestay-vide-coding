import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { MobileMenu } from "./mobile-menu";

vi.mock("next/navigation", () => ({ usePathname: () => "/phong" }));

const items = [
  { label: "Trang chủ", href: "/" },
  { label: "Phòng", href: "/phong" },
];

it("mở menu khi bấm nút và đánh dấu trang đang xem", async () => {
  render(<MobileMenu items={items} />);
  const toggle = screen.getByRole("button", { name: "Menu" });

  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

  await userEvent.click(toggle);

  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const menu = screen.getByRole("navigation", { name: "Menu điện thoại" });
  expect(menu).toBeVisible();
  expect(screen.getByRole("link", { name: "Phòng" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current");
});

it("đóng menu bằng phím Esc và trả focus về nút mở", async () => {
  const user = userEvent.setup();
  render(<MobileMenu items={items} />);
  const toggle = screen.getByRole("button", { name: "Menu" });

  await user.click(toggle);
  await user.tab();
  expect(screen.getByRole("link", { name: "Trang chủ" })).toHaveFocus();

  await user.keyboard("{Escape}");

  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

it("đóng menu sau khi chọn một trang", async () => {
  const user = userEvent.setup();
  render(<MobileMenu items={items} />);
  const toggle = screen.getByRole("button", { name: "Menu" });

  await user.click(toggle);
  await user.click(screen.getByRole("link", { name: "Trang chủ" }));

  expect(toggle).toHaveAttribute("aria-expanded", "false");
});
