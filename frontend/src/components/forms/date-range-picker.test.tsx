import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { setDesktopViewport } from "@/testing/browser-apis";

import { DateRangePicker } from "./date-range-picker";

function renderPicker(props: Partial<Parameters<typeof DateRangePicker>[0]> = {}) {
  const onChange = vi.fn();
  render(
    <form aria-label="Thử">
      <DateRangePicker
        fromName="nhan"
        toName="tra"
        fromLabel="Nhận phòng"
        toLabel="Trả phòng"
        minDate="2026-12-18"
        onChange={onChange}
        {...props}
      />
    </form>,
  );
  return { onChange };
}

function hiddenValue(name: string) {
  // Bảng trượt ẩn phần còn lại của trang với trình đọc màn hình, nên tìm cả phần tử ẩn.
  const form = screen.getByRole("form", { name: "Thử", hidden: true });
  return new FormData(form as HTMLFormElement).get(name);
}

const day = (label: RegExp) => screen.getByRole("button", { name: label });

describe("trên máy tính", () => {
  it("chọn ngày nhận rồi ngày trả trên một lịch, đóng lịch và trả focus về ô ngày trả", async () => {
    setDesktopViewport(true);
    const user = userEvent.setup();
    const { onChange } = renderPicker();

    await user.click(screen.getByRole("button", { name: /Nhận phòng/ }));
    const dialog = await screen.findByRole("dialog", { name: "Chọn ngày nhận và trả phòng" });
    expect(within(dialog).getByText("Chọn ngày nhận phòng")).toBeInTheDocument();

    await user.click(day(/ngày 20 tháng 12 năm 2026/));
    expect(within(dialog).getByText("Chọn ngày trả phòng")).toBeInTheDocument();
    await user.click(day(/ngày 2 tháng 01 năm 2027/));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith({ from: "2026-12-20", to: "2027-01-02" });
    expect(hiddenValue("nhan")).toBe("2026-12-20");
    expect(hiddenValue("tra")).toBe("2027-01-02");
    const checkOut = screen.getByRole("button", { name: /Trả phòng/ });
    expect(checkOut).toHaveAccessibleName("Trả phòng 02/01/2027");
    expect(checkOut).toHaveFocus();
  });

  it("không cho chọn ngày trước ngày sớm nhất", async () => {
    setDesktopViewport(true);
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("button", { name: /Nhận phòng/ }));

    expect(day(/ngày 17 tháng 12 năm 2026/)).toBeDisabled();
    expect(day(/ngày 18 tháng 12 năm 2026/)).toBeEnabled();
  });

  it("xóa ngày đã chọn", async () => {
    setDesktopViewport(true);
    const user = userEvent.setup();
    renderPicker({ defaultValue: { from: "2026-12-20", to: "2026-12-22" } });

    await user.click(screen.getByRole("button", { name: /Trả phòng/ }));
    expect(await screen.findByText("20/12/2026 – 22/12/2026 · 2 đêm")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xóa ngày" }));

    expect(hiddenValue("nhan")).toBe("");
    expect(hiddenValue("tra")).toBe("");
  });
});

describe("trên điện thoại", () => {
  it("mở bảng chọn ngày, giữ bảng mở sau khi chọn đủ và đóng bằng nút Xong", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("button", { name: /Nhận phòng/ }));
    const sheet = await screen.findByRole("dialog", { name: "Chọn ngày nhận và trả phòng" });
    await user.click(day(/ngày 24 tháng 12 năm 2026/));
    await user.click(day(/ngày 26 tháng 12 năm 2026/));

    expect(within(sheet).getByText("24/12/2026 – 26/12/2026 · 2 đêm")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Xong" }));

    expect(hiddenValue("nhan")).toBe("2026-12-24");
    expect(hiddenValue("tra")).toBe("2026-12-26");
  });
});

it("hiện lỗi ngay dưới ô và gắn vào ô bằng aria-describedby", () => {
  renderPicker({ errors: { to: "Chọn ngày trả phòng" } });

  const checkOut = screen.getByRole("button", { name: /Trả phòng/ });
  expect(checkOut).toHaveAttribute("aria-invalid", "true");
  expect(checkOut).toHaveAccessibleDescription("Chọn ngày trả phòng");
});

describe("lịch nằm sẵn trong trang", () => {
  it("không cướp focus khi tắt shouldAutoFocus, kẻo trang tự cuộn tới lịch", () => {
    renderPicker({ isInline: true, shouldAutoFocus: false });
    expect(document.body).toHaveFocus();
  });

  it("đưa focus vào lịch theo mặc định, như khi mở trong bảng trượt", () => {
    renderPicker({ isInline: true });
    expect(document.body).not.toHaveFocus();
  });
});
