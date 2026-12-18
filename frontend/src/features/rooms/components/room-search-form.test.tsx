import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { RoomSearchForm } from "./room-search-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
});

async function fillDates(checkIn: string, checkOut: string) {
  const user = userEvent.setup();
  if (checkIn) await user.type(screen.getByLabelText("Nhận phòng"), checkIn);
  if (checkOut) await user.type(screen.getByLabelText("Trả phòng"), checkOut);
  return user;
}

it("dẫn sang danh sách phòng với ngày và số khách trên URL", async () => {
  render(<RoomSearchForm />);
  const user = await fillDates("2099-12-31", "2100-01-02");
  await user.selectOptions(screen.getByLabelText("Số khách"), "3");

  await user.click(screen.getByRole("button", { name: "Tìm phòng trống" }));

  expect(push).toHaveBeenCalledWith("/phong?nhan=2099-12-31&tra=2100-01-02&khach=3");
});

it("không chọn ngày thì vẫn tìm với số khách mặc định", async () => {
  const user = userEvent.setup();
  render(<RoomSearchForm />);

  await user.click(screen.getByRole("button", { name: "Tìm phòng trống" }));

  expect(push).toHaveBeenCalledWith("/phong?khach=2");
});

it("báo lỗi ngay cạnh ô khi ngày trả không sau ngày nhận và không chuyển trang", async () => {
  render(<RoomSearchForm />);
  const user = await fillDates("2099-12-20", "2099-12-20");

  await user.click(screen.getByRole("button", { name: "Tìm phòng trống" }));

  const checkOut = screen.getByLabelText("Trả phòng");
  expect(checkOut).toHaveAttribute("aria-invalid", "true");
  expect(checkOut).toHaveAccessibleDescription("Ngày trả phòng phải sau ngày nhận phòng");
  expect(push).not.toHaveBeenCalled();
});

it("xóa lỗi sau khi sửa lại và gửi thành công", async () => {
  render(<RoomSearchForm />);
  const user = await fillDates("2099-12-20", "");
  await user.click(screen.getByRole("button", { name: "Tìm phòng trống" }));
  expect(screen.getByText("Chọn ngày trả phòng")).toBeInTheDocument();

  await user.type(screen.getByLabelText("Trả phòng"), "2099-12-21");
  await user.click(screen.getByRole("button", { name: "Tìm phòng trống" }));

  expect(screen.queryByText("Chọn ngày trả phòng")).not.toBeInTheDocument();
  expect(push).toHaveBeenCalledWith("/phong?nhan=2099-12-20&tra=2099-12-21&khach=2");
});
