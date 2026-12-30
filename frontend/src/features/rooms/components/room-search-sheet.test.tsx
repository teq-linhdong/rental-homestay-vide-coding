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

const combos = ["2h", "4h", "7h", "overnight"] as const;
const branches = [
  { slug: "ho-tay", name: "Hồ Tây", combos: [...combos] },
  { slug: "cau-giay", name: "Cầu Giấy", combos: [...combos] },
];

const search: RoomListSearch = {
  checkIn: "2026-12-20",
  checkOut: "2026-12-22",
  guests: 3,
  price: undefined,
  roomTypes: [],
  amenities: ["bon-tam"],
  sort: "gia-giam",
};

it("điện thoại: nút tóm tắt mở bảng, đổi ngày rồi xem phòng, giữ giá, tiện nghi và sắp xếp", async () => {
  const user = setupUser();
  render(<RoomSearchSheet search={{ ...search, price: "duoi-500" }} branches={branches} />);

  const summary = screen.getByRole("button", { name: /20\/12 – 22\/12 · 3 khách/ });
  await user.click(summary);
  const sheet = await screen.findByRole("dialog", { name: "Tìm phòng trống" });

  await user.click(within(sheet).getByRole("button", { name: /ngày 24 tháng 12 năm 2026/ }));
  await user.click(within(sheet).getByRole("button", { name: /ngày 26 tháng 12 năm 2026/ }));
  await user.click(within(sheet).getByRole("button", { name: "Xem phòng" }));

  expect(push).toHaveBeenCalledWith(
    "/phong?nhan=2026-12-24&tra=2026-12-26&khach=3&gia=duoi-500&tien-nghi=bon-tam&xep=gia-giam",
  );
  // vaul chỉ gỡ bảng khỏi DOM sau hiệu ứng trượt (jsdom không chạy), nên kiểm tra trạng thái của nút mở.
  expect(summary).toHaveAttribute("aria-expanded", "false");
});

it("máy tính: thanh tìm kiếm điền sẵn ngày và số khách hiện tại, đổi số khách rồi tìm", async () => {
  const user = setupUser();
  render(<RoomSearchForm layout="bar" branches={branches} defaultSearch={search} />);

  expect(screen.getByRole("button", { name: /Nhận phòng/ })).toHaveAccessibleName(
    "Nhận phòng 20/12/2026",
  );
  await user.click(screen.getByRole("combobox", { name: "Số khách" }));
  await user.click(await screen.findByRole("option", { name: "2 khách" }));
  await user.click(screen.getByRole("button", { name: "Tìm phòng" }));

  expect(push).toHaveBeenCalledWith(
    "/phong?nhan=2026-12-20&tra=2026-12-22&khach=2&tien-nghi=bon-tam&xep=gia-giam",
  );
});

it("điện thoại: nút tóm tắt hiện cơ sở đang chọn, đổi cơ sở trong bảng rồi xem phòng", async () => {
  const user = setupUser();
  render(<RoomSearchSheet search={{ ...search, branch: "ho-tay" }} branches={branches} />);

  const summary = screen.getByRole("button", { name: /Cơ sở Hồ Tây/ });
  await user.click(summary);
  const sheet = await screen.findByRole("dialog", { name: "Tìm phòng trống" });
  await user.click(within(sheet).getByRole("combobox", { name: "Cơ sở" }));
  await user.click(await screen.findByRole("option", { name: "Cầu Giấy" }));
  await user.click(within(sheet).getByRole("button", { name: "Xem phòng" }));

  expect(push).toHaveBeenCalledWith(
    "/phong?co-so=cau-giay&nhan=2026-12-20&tra=2026-12-22&khach=3&tien-nghi=bon-tam&xep=gia-giam",
  );
});
