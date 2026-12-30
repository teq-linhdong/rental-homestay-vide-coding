import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { setDesktopViewport } from "@/testing/browser-apis";

import { RoomSearchForm } from "./room-search-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  // Cố định "hôm nay" là 18/12/2026 theo giờ Việt Nam để lịch mở đúng tháng.
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2026-12-18T03:00:00Z") });
  setDesktopViewport(true);
});

afterEach(() => {
  vi.useRealTimers();
});

const setupUser = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const search = () => screen.getByRole("button", { name: "Tìm phòng trống" });
const combos = ["2h", "4h", "7h", "overnight"] as const;
const branches = [
  { slug: "ho-tay", name: "Hồ Tây", combos: [...combos] },
  { slug: "cau-giay", name: "Cầu Giấy", combos: [...combos] },
];

it("dẫn sang danh sách phòng với ngày và số khách trên URL", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(screen.getByRole("button", { name: /Nhận phòng/ }));
  await user.click(await screen.findByRole("button", { name: /ngày 31 tháng 12 năm 2026/ }));
  await user.click(screen.getByRole("button", { name: /ngày 2 tháng 01 năm 2027/ }));
  await user.click(screen.getByRole("combobox", { name: "Số khách" }));
  await user.click(await screen.findByRole("option", { name: "3 khách" }));
  await user.click(search());

  expect(push).toHaveBeenCalledWith("/phong?nhan=2026-12-31&tra=2027-01-02&khach=3");
});

it("không chọn ngày thì vẫn tìm với số khách mặc định", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(search());

  expect(push).toHaveBeenCalledWith("/phong?khach=2");
});

it("chỉ chọn ngày nhận thì báo lỗi cạnh ô ngày trả, chọn tiếp thì lỗi biến mất", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(screen.getByRole("button", { name: /Nhận phòng/ }));
  await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 12 năm 2026/ }));
  await user.keyboard("{Escape}");
  await user.click(search());

  const checkOut = screen.getByRole("button", { name: /Trả phòng/ });
  expect(checkOut).toHaveAccessibleDescription("Chọn ngày trả phòng");
  expect(push).not.toHaveBeenCalled();

  await user.click(checkOut);
  await user.click(await screen.findByRole("button", { name: /ngày 21 tháng 12 năm 2026/ }));

  expect(screen.queryByText("Chọn ngày trả phòng")).not.toBeInTheDocument();
  await user.click(search());
  expect(push).toHaveBeenCalledWith("/phong?nhan=2026-12-20&tra=2026-12-21&khach=2");
});

it("chọn cơ sở thì ghi cơ sở lên URL; mặc định là tất cả cơ sở", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  const branch = screen.getByRole("combobox", { name: "Cơ sở" });
  expect(branch).toHaveTextContent("Tất cả cơ sở");

  await user.click(branch);
  await user.click(await screen.findByRole("option", { name: "Cầu Giấy" }));
  await user.click(search());

  expect(push).toHaveBeenCalledWith("/phong?co-so=cau-giay&khach=2");
});

it("cơ sở trên URL không còn tồn tại thì ô hiện tất cả cơ sở", () => {
  render(
    <RoomSearchForm
      branches={branches}
      defaultSearch={{ branch: "da-dong-cua", roomTypes: [], amenities: [], sort: "gia-tang" }}
    />,
  );

  expect(screen.getByRole("combobox", { name: "Cơ sở" })).toHaveTextContent("Tất cả cơ sở");
});

it("chọn Combo thì tìm theo combo, ngày và giờ nhận", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(screen.getByRole("button", { name: "Combo" }));
  expect(screen.queryByRole("button", { name: /Trả phòng/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole("combobox", { name: "Combo" }));
  await user.click(await screen.findByRole("option", { name: "Combo 4h" }));
  await user.click(screen.getByRole("button", { name: /Ngày/ }));
  await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 12 năm 2026/ }));
  await user.click(search());

  expect(push).toHaveBeenCalledWith(
    "/phong?kieu=gio&ngay=2026-12-20&tu=14&so-gio=4&combo=4h&khach=2",
  );
});

it("combo đêm chỉ hỏi ngày nhận", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(screen.getByRole("button", { name: "Combo" }));
  await user.click(screen.getByRole("combobox", { name: "Combo" }));
  await user.click(await screen.findByRole("option", { name: "Combo đêm" }));
  expect(screen.queryByRole("combobox", { name: "Giờ nhận" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /Ngày nhận/ }));
  await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 12 năm 2026/ }));
  await user.click(search());

  expect(push).toHaveBeenCalledWith("/phong?kieu=qua-dem&ngay=2026-12-20&khach=2");
});

it("combo không chọn ngày thì vẫn tìm, giữ combo trên URL", async () => {
  const user = setupUser();
  render(<RoomSearchForm branches={branches} />);

  await user.click(screen.getByRole("button", { name: "Combo" }));
  await user.click(search());

  expect(push).toHaveBeenCalledWith("/phong?kieu=gio&combo=2h&khach=2");
});

it("chỉ liệt kê combo mà cơ sở đang chọn có bán", async () => {
  const user = setupUser();
  render(
    <RoomSearchForm
      branches={[{ slug: "kove-living", name: "Kove Living", combos: ["3h", "6h", "overnight"] }]}
    />,
  );

  await user.click(screen.getByRole("button", { name: "Combo" }));
  await user.click(screen.getByRole("combobox", { name: "Combo" }));

  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
    "Combo 3h",
    "Combo 6h",
    "Combo đêm",
  ]);
});
