import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { RoomListSearch } from "@/features/rooms/utils/room-search";

import { RoomSearchForm } from "./room-search-form";
import { RoomSearchSheet } from "./room-search-sheet";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2026-12-18T03:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

const setupUser = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

const search: RoomListSearch = {
  checkIn: "2026-12-20",
  checkOut: "2026-12-22",
  guests: 3,
  price: undefined,
  amenities: ["bon-tam"],
  sort: "gia-giam",
};

it("điện thoại: nút tóm tắt mở bảng, đổi ngày và giá rồi xem phòng, giữ tiện nghi và sắp xếp", async () => {
  const user = setupUser();
  render(<RoomSearchSheet search={search} />);

  const summary = screen.getByRole("button", { name: /20\/12 – 22\/12 · 3 khách/ });
  await user.click(summary);
  const sheet = await screen.findByRole("dialog", { name: "Tìm phòng trống" });

  await user.click(within(sheet).getByRole("button", { name: /ngày 24 tháng 12 năm 2026/ }));
  await user.click(within(sheet).getByRole("button", { name: /ngày 26 tháng 12 năm 2026/ }));
  await user.click(within(sheet).getByRole("combobox", { name: "Giá mỗi đêm" }));
  await user.click(await screen.findByRole("option", { name: "Dưới 500.000đ" }));
  await user.click(within(sheet).getByRole("button", { name: "Xem phòng" }));

  expect(push).toHaveBeenCalledWith(
    "/phong?nhan=2026-12-24&tra=2026-12-26&khach=3&gia=duoi-500&tien-nghi=bon-tam&xep=gia-giam",
  );
  // vaul chỉ gỡ bảng khỏi DOM sau hiệu ứng trượt (jsdom không chạy), nên kiểm tra trạng thái của nút mở.
  expect(summary).toHaveAttribute("aria-expanded", "false");
});

it("máy tính: thanh tìm kiếm điền sẵn bộ lọc hiện tại và bỏ lọc giá khi chọn Mọi mức giá", async () => {
  const user = setupUser();
  render(<RoomSearchForm layout="bar" defaultSearch={{ ...search, price: "tren-800" }} />);

  expect(screen.getByRole("button", { name: /Nhận phòng/ })).toHaveAccessibleName(
    "Nhận phòng 20/12/2026",
  );
  expect(screen.getByRole("combobox", { name: "Số khách" })).toHaveTextContent("3 khách");

  await user.click(screen.getByRole("combobox", { name: "Giá mỗi đêm" }));
  await user.click(await screen.findByRole("option", { name: "Mọi mức giá" }));
  await user.click(screen.getByRole("button", { name: "Cập nhật" }));

  expect(push).toHaveBeenCalledWith(
    "/phong?nhan=2026-12-20&tra=2026-12-22&khach=3&tien-nghi=bon-tam&xep=gia-giam",
  );
});
