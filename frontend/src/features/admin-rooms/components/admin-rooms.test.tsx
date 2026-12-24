import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminRooms } from "./admin-rooms";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const BRANCHES = "http://localhost:3000/api/v1/admin/branches";
const ROOMS = "http://localhost:3000/api/v1/admin/rooms";
const ROOM = "http://localhost:3000/api/v1/admin/rooms/:slug";

const BRANCHES_BODY = {
  items: [
    {
      slug: "ho-tay",
      name: "Hồ Tây",
      district: "Tây Hồ",
      address: "12 Nghi Tàm, Tây Hồ, Hà Nội",
      mapUrl: null,
      isActive: true,
    },
  ],
};

const ROOM_BODY = {
  slug: "phong-ban-cong",
  branchSlug: "ho-tay",
  code: "P.201",
  name: "Phòng Ban Công",
  description: "Ban công nhìn ra hồ.",
  maxGuests: 3,
  includedGuests: 2,
  extraGuestFeeVnd: 100000,
  isActive: true,
  nightPrice: 450000,
  hourFirstPrice: 160000,
  hourNextPrice: 60000,
  imageCount: 5,
};

const ROOMS_BODY = {
  items: [
    ROOM_BODY,
    {
      ...ROOM_BODY,
      slug: "phong-studio",
      code: "P.105",
      name: "Phòng Studio",
      isActive: false,
      nightPrice: 380000,
      hourFirstPrice: null,
      hourNextPrice: null,
      imageCount: 0,
    },
  ],
};

function renderRooms() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminRooms />
    </QueryClientProvider>,
  );
}

type PutResolver = Parameters<typeof http.put>[1];

function useFixtures(put?: PutResolver) {
  mockServer.use(
    http.get(BRANCHES, () => HttpResponse.json(BRANCHES_BODY)),
    http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
    http.put(ROOM, put ?? (() => HttpResponse.json(ROOM_BODY))),
  );
}

describe("AdminRooms", () => {
  it("hiện giá và trạng thái của phòng, phòng ẩn không có giá giờ hiện dấu gạch", async () => {
    useFixtures();

    renderRooms();

    const table = await screen.findByRole("table", { name: "Danh sách phòng và giá" });
    const studio = within(table).getByText("Phòng Studio").closest("tr");
    if (!studio) throw new Error("không thấy dòng phòng Studio");

    expect(within(studio).getByText("380.000")).toBeInTheDocument();
    expect(within(studio).getByText("Đang ẩn")).toBeInTheDocument();
    expect(within(studio).getByText("—")).toBeInTheDocument();
  });

  it("chọn phòng thì form sửa hiện đúng giá và sức chứa của phòng đó", async () => {
    const user = userEvent.setup();
    useFixtures();

    renderRooms();
    await user.click(await screen.findByRole("button", { name: "Sửa phòng P.201" }));

    const form = await screen.findByRole("form", { name: "Sửa phòng P.201" });
    expect(within(form).getByLabelText("Giá đêm (VND)")).toHaveValue("450000");
    expect(within(form).getByLabelText("Giá giờ đầu (VND)")).toHaveValue("160000");
    expect(within(form).getByLabelText("Sức chứa (khách)")).toHaveValue("3");
  });

  // Test này kiểm tra quy tắc cặp giá giờ ngay trên giao diện: không gửi khi chỉ có một mức.
  it("không gửi khi chỉ nhập giá giờ đầu", async () => {
    const user = userEvent.setup();
    const put = vi.fn(() => HttpResponse.json(ROOM_BODY));
    useFixtures(put);

    renderRooms();
    await user.click(await screen.findByRole("button", { name: "Sửa phòng P.201" }));
    const form = await screen.findByRole("form", { name: "Sửa phòng P.201" });

    await user.clear(within(form).getByLabelText("Giá mỗi giờ sau (VND)"));
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(
      await within(form).findByText(
        "Nhập cả giá giờ đầu và giá mỗi giờ sau, hoặc để trống cả hai.",
      ),
    ).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it("lưu giá đổi thành số đồng và báo đã lưu", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    useFixtures(async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json({ ...ROOM_BODY, nightPrice: 500000 });
    });

    renderRooms();
    await user.click(await screen.findByRole("button", { name: "Sửa phòng P.201" }));
    const form = await screen.findByRole("form", { name: "Sửa phòng P.201" });

    const night = within(form).getByLabelText("Giá đêm (VND)");
    await user.clear(night);
    await user.type(night, "500.000");
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(await within(form).findByRole("status")).toHaveTextContent("Đã lưu.");
    expect(sent).toMatchObject({
      nightPrice: 500000,
      hourFirstPrice: 160000,
      hourNextPrice: 60000,
    });
  });

  it("ẩn phòng bằng cách bỏ chọn hiện phòng, không xóa", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    useFixtures(async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json({ ...ROOM_BODY, isActive: false });
    });

    renderRooms();
    await user.click(await screen.findByRole("button", { name: "Sửa phòng P.201" }));
    const form = await screen.findByRole("form", { name: "Sửa phòng P.201" });

    await user.click(within(form).getByRole("checkbox", { name: "Hiện phòng cho khách" }));
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(await within(form).findByRole("status")).toHaveTextContent("Đã lưu.");
    expect(sent).toMatchObject({ isActive: false });
  });
});
