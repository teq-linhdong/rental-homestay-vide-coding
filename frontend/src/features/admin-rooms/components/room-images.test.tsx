import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import * as roomImagesApi from "@/features/admin-rooms/api/room-images";
import { mockServer } from "@/testing/mock-server";

import { RoomImages } from "./room-images";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const IMAGES = "http://localhost:3000/api/v1/admin/rooms/:slug/images";
const ORDER = "http://localhost:3000/api/v1/admin/rooms/:slug/images/order";
const IMAGE = "http://localhost:3000/api/v1/admin/rooms/:slug/images/:id";

const ITEMS = [
  { id: 1, url: "http://localhost:9000/b/a.jpg", alt: "Giường", sortOrder: 0 },
  { id: 2, url: "http://localhost:9000/b/b.jpg", alt: "Ban công", sortOrder: 1 },
];

function renderImages(items = ITEMS) {
  mockServer.use(http.get(IMAGES, () => HttpResponse.json({ items })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RoomImages slug="phong-ban-cong" />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("RoomImages", () => {
  it("báo phòng chưa có ảnh", async () => {
    renderImages([]);

    expect(await screen.findByText("Phòng chưa có ảnh")).toBeInTheDocument();
  });

  // Vitest không đọc được file của jsdom trong FormData, nên hai test tải lên giả lập hàm gửi.
  // Body multipart thật được kiểm tra ở `api/room-images.test.ts`.
  it("tải lên kèm mô tả rồi bỏ ảnh khỏi danh sách chờ", async () => {
    const user = userEvent.setup();
    const upload = vi
      .spyOn(roomImagesApi, "uploadAdminRoomImage")
      .mockResolvedValue({ status: "ok", data: { id: 3, url: "", alt: "", sortOrder: 2 } });
    const file = new File(["x"], "phong.jpg", { type: "image/jpeg" });
    renderImages([]);

    await user.upload(screen.getByLabelText("Chọn file ảnh"), file);
    await user.type(screen.getByLabelText("Mô tả ảnh (không bắt buộc)"), " Cửa sổ ");
    await user.click(screen.getByRole("button", { name: "Tải lên 1 ảnh" }));

    expect(await screen.findByText("Đã tải lên 1 ảnh.")).toBeInTheDocument();
    expect(upload).toHaveBeenCalledWith("phong-ban-cong", file, "Cửa sổ");
    expect(screen.queryByRole("region", { name: "Ảnh chờ tải lên" })).not.toBeInTheDocument();
  });

  it("giữ ảnh tải lỗi để thử lại", async () => {
    const user = userEvent.setup();
    vi.spyOn(roomImagesApi, "uploadAdminRoomImage").mockResolvedValue({ status: "error" });
    renderImages([]);

    await user.upload(
      screen.getByLabelText("Chọn file ảnh"),
      new File(["x"], "phong.jpg", { type: "image/jpeg" }),
    );
    await user.click(screen.getByRole("button", { name: "Tải lên 1 ảnh" }));

    expect(await screen.findByText(/Không tải được phong\.jpg/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tải lên 1 ảnh" })).toBeEnabled();
  });

  it("báo file không gửi được mà không gọi API", async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderImages([]);

    await user.upload(
      screen.getByLabelText("Chọn file ảnh"),
      new File(["x"], "anh.heic", { type: "image/heic" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent("anh.heic: chỉ nhận JPG, PNG hoặc WebP.");
    expect(screen.queryByRole("button", { name: /^Tải lên \d/ })).not.toBeInTheDocument();
  });

  it("đổi thứ tự bằng cách gửi đủ mã ảnh theo thứ tự mới", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    mockServer.use(
      http.put(ORDER, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ items: ITEMS });
      }),
    );
    renderImages();

    expect(await screen.findByRole("button", { name: "Đưa Giường lên trước" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Đưa Giường ra sau" }));

    await waitFor(() => expect(sent).toEqual({ imageIds: [2, 1] }));
  });

  it("chỉ xóa sau khi xác nhận", async () => {
    const user = userEvent.setup();
    const deleted = vi.fn();
    mockServer.use(
      http.delete(IMAGE, ({ params }) => {
        deleted(params["id"]);
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderImages();

    await user.click(await screen.findByRole("button", { name: "Xóa Ban công" }));
    expect(deleted).not.toHaveBeenCalled();

    const confirm = screen.getByRole("group", { name: "Xác nhận xóa Ban công" });
    await user.click(within(confirm).getByRole("button", { name: "Xóa ảnh" }));

    expect(await screen.findByText("Đã xóa ảnh.")).toBeInTheDocument();
    expect(deleted).toHaveBeenCalledWith("2");
  });

  it("chặn trình duyệt mở file thả ra ngoài khung, không chặn kéo chữ", () => {
    renderImages([]);

    // fireEvent trả false khi sự kiện đã bị preventDefault.
    expect(fireEvent.dragOver(document.body, { dataTransfer: { types: ["Files"] } })).toBe(false);
    expect(fireEvent.drop(document.body, { dataTransfer: { types: ["Files"] } })).toBe(false);
    expect(fireEvent.drop(document.body, { dataTransfer: { types: ["text/plain"] } })).toBe(true);
  });
});
