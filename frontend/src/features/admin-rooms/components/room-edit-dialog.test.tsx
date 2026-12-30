import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import * as roomImagesApi from "@/features/admin-rooms/api/room-images";
import * as roomsApi from "@/features/admin-rooms/api/rooms";
import { mockServer } from "@/testing/mock-server";

import { RoomEditDialog } from "./room-edit-dialog";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const ROOM: roomsApi.AdminRoom = {
  slug: "phong-ban-cong",
  branchSlug: "ho-tay",
  code: "P.201",
  roomType: "standard",
  name: "Phòng Ban Công",
  description: "Phòng nhỏ.",
  maxGuests: 2,
  includedGuests: 2,
  extraGuestFeeVnd: 0,
  isActive: true,
  nightPrice: 450000,
  comboPrices: {
    twoHours: 390000,
    threeHours: null,
    fourHours: 510000,
    sixHours: null,
    sevenHours: 760000,
    overnight: 810000,
    extraHour: 80000,
  },
  imageCount: 0,
};

async function renderWithPendingImage() {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onSaved = vi.fn();
  mockServer.use(
    http.get("http://localhost:3000/api/v1/admin/rooms/:slug/images", () =>
      HttpResponse.json({ items: [] }),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <RoomEditDialog
          branches={[{ slug: "ho-tay", name: "Hồ Tây" } as roomsApi.AdminBranch]}
          room={ROOM}
          onSaved={onSaved}
          onClose={onClose}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
  await user.click(screen.getByRole("tab", { name: "Ảnh (0)" }));
  await user.upload(
    screen.getByLabelText("Chọn file ảnh"),
    new File(["x"], "phong.jpg", { type: "image/jpeg" }),
  );
  return { user, onClose, onSaved };
}

describe("RoomEditDialog", () => {
  it("hỏi trước khi đóng khi còn ảnh chờ", async () => {
    const { user, onClose } = await renderWithPendingImage();

    await user.keyboard("{Escape}");
    const confirm = screen.getByRole("group", { name: "Xác nhận bỏ ảnh chưa tải" });
    expect(confirm).toHaveTextContent("Bỏ 1 ảnh chưa tải lên?");
    await user.click(within(confirm).getByRole("button", { name: "Ở lại" }));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Bỏ ảnh và đóng" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("lưu xong vẫn mở và chuyển sang tab Ảnh khi còn ảnh chờ", async () => {
    vi.spyOn(roomsApi, "updateAdminRoom").mockResolvedValue({ status: "ok", data: ROOM });
    const { user, onClose, onSaved } = await renderWithPendingImage();

    await user.click(screen.getByRole("tab", { name: "Thông tin và giá" }));
    await user.type(screen.getByLabelText("Tên phòng"), " mới");
    await user.click(screen.getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Đã lưu thông tin phòng.")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Ảnh (0)" })).toHaveAttribute("aria-selected", "true");
    expect(onSaved).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("không đóng được khi đang tải, và chặn tải lại trang", async () => {
    let finish: () => void = () => {};
    vi.spyOn(roomImagesApi, "uploadAdminRoomImage").mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ status: "ok", data: { id: 1, url: "", alt: "", sortOrder: 0 } });
        }),
    );
    const { user, onClose } = await renderWithPendingImage();
    await user.click(screen.getByRole("button", { name: "Tải lên 1 ảnh" }));

    await user.keyboard("{Escape}");
    expect(screen.getByText("Chờ tải xong rồi đóng.")).toBeInTheDocument();
    expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);

    finish();
    await waitFor(() =>
      expect(screen.queryByText("Chờ tải xong rồi đóng.")).not.toBeInTheDocument(),
    );
    expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("tải xong trong lúc đang lưu thì đóng, không báo còn 0 ảnh", async () => {
    let finishSave: () => void = () => {};
    vi.spyOn(roomsApi, "updateAdminRoom").mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSave = () => resolve({ status: "ok", data: ROOM });
        }),
    );
    vi.spyOn(roomImagesApi, "uploadAdminRoomImage").mockResolvedValue({
      status: "ok",
      data: { id: 1, url: "", alt: "", sortOrder: 0 },
    });
    const { user, onClose } = await renderWithPendingImage();

    await user.click(screen.getByRole("tab", { name: "Thông tin và giá" }));
    await user.type(screen.getByLabelText("Tên phòng"), " mới");
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    await user.click(screen.getByRole("tab", { name: "Ảnh (0)" }));
    await user.click(screen.getByRole("button", { name: "Tải lên 1 ảnh" }));
    expect(await screen.findByText("Đã tải lên 1 ảnh.")).toBeInTheDocument();
    finishSave();

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(screen.queryByText("Đã lưu thông tin phòng.")).not.toBeInTheDocument();
  });
});
