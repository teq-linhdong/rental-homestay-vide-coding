import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import { mockServer } from "@/testing/mock-server";

import { AdminRooms } from "./admin-rooms";

const { replace, push } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const BRANCHES = "http://localhost:3000/api/v1/admin/branches";
const BRANCH = "http://localhost:3000/api/v1/admin/branches/:slug";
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
  roomType: "deluxe",
  name: "Phòng Ban Công",
  description: "Ban công nhìn ra hồ.",
  maxGuests: 3,
  includedGuests: 2,
  extraGuestFeeVnd: 100000,
  isActive: true,
  nightPrice: 450000,
  comboPrices: {
    twoHours: 390000,
    fourHours: 510000,
    sevenHours: 760000,
    overnight: 810000,
    extraHour: 80000,
  },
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
      imageCount: 0,
    },
  ],
};

type PutResolver = Parameters<typeof http.put>[1];

function renderRooms(branch?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AdminRooms branch={branch} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function useFixtures(put?: PutResolver) {
  mockServer.use(
    http.get(BRANCHES, () => HttpResponse.json(BRANCHES_BODY)),
    http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
    http.put(ROOM, put ?? (() => HttpResponse.json(ROOM_BODY))),
  );
}

async function openEditRoom(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Sửa phòng P.201" }));

  return screen.findByRole("form", { name: "Sửa phòng P.201" });
}

function useTwoBranches() {
  const [hoTay] = BRANCHES_BODY.items;
  mockServer.use(
    http.get(BRANCHES, () =>
      HttpResponse.json({
        items: [
          hoTay,
          { ...hoTay, slug: "hoan-kiem", name: "Hoàn Kiếm" },
          { ...hoTay, slug: "cau-giay", name: "Cầu Giấy" },
        ],
      }),
    ),
    http.get(ROOMS, () =>
      HttpResponse.json({
        items: [
          ROOM_BODY,
          { ...ROOM_BODY, slug: "phong-bon-tam", branchSlug: "hoan-kiem", name: "Phòng Bồn Tắm" },
        ],
      }),
    ),
  );
}

async function findRoomTable() {
  return screen.findByRole("table", { name: "Danh sách phòng và giá" });
}

describe("AdminRooms", () => {
  it("chỉ hiện phòng của cơ sở đang lọc", async () => {
    useTwoBranches();

    renderRooms("hoan-kiem");

    const table = await findRoomTable();
    expect(within(table).getByText("Phòng Bồn Tắm")).toBeInTheDocument();
    expect(within(table).queryByText("Phòng Ban Công")).not.toBeInTheDocument();
  });

  it("cơ sở trên URL không tồn tại thì hiện mọi phòng", async () => {
    useTwoBranches();

    renderRooms("khong-co");

    const table = await findRoomTable();
    expect(within(table).getByText("Phòng Bồn Tắm")).toBeInTheDocument();
    expect(within(table).getByText("Phòng Ban Công")).toBeInTheDocument();
  });

  it("cơ sở chưa có phòng thì báo trống", async () => {
    useTwoBranches();

    renderRooms("cau-giay");

    expect(await screen.findByText("Cơ sở này chưa có phòng nào.")).toBeInTheDocument();
  });

  it("chọn cơ sở thì ghi bộ lọc lên URL, chọn tất cả thì bỏ", async () => {
    const user = userEvent.setup();
    useTwoBranches();

    renderRooms("hoan-kiem");
    await findRoomTable();
    const select = screen.getByRole("combobox", { name: "Cơ sở:" });

    await user.click(select);
    await user.click(screen.getByRole("option", { name: "Hồ Tây" }));
    expect(push).toHaveBeenLastCalledWith("/admin/phong-va-gia?co-so=ho-tay", { scroll: false });

    await user.click(select);
    await user.click(screen.getByRole("option", { name: "Tất cả cơ sở" }));
    expect(push).toHaveBeenLastCalledWith("/admin/phong-va-gia", { scroll: false });
  });

  it("hiện giá ngày, giá combo và trạng thái của phòng", async () => {
    useFixtures();

    renderRooms();

    const table = await screen.findByRole("table", { name: "Danh sách phòng và giá" });
    const studio = within(table).getByText("Phòng Studio").closest("tr");
    if (!studio) throw new Error("không thấy dòng phòng Studio");

    expect(within(studio).getByText("380.000")).toBeInTheDocument();
    expect(within(studio).getByText("Đang ẩn")).toBeInTheDocument();
    expect(within(studio).getByText("390.000 / 810.000")).toBeInTheDocument();
  });

  it("chọn phòng thì form sửa hiện đúng giá và sức chứa của phòng đó", async () => {
    const user = userEvent.setup();
    useFixtures();

    renderRooms();
    const form = await openEditRoom(user);

    expect(within(form).getByLabelText("Ngày (14h–12h)")).toHaveValue("450000");
    expect(within(form).getByLabelText("Combo 2h")).toHaveValue("390000");
    expect(within(form).getByLabelText("Combo đêm (21h–9h)")).toHaveValue("810000");
    expect(within(form).getByLabelText("Sức chứa (khách)")).toHaveValue("3");
  });

  it("hiện loại của phòng và gửi loại mới khi đổi", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    useFixtures(async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json({ ...ROOM_BODY, roomType: "family-sky-villa" });
    });

    renderRooms();
    const form = await openEditRoom(user);
    const select = within(form).getByRole("combobox", { name: "Loại phòng" });
    expect(select).toHaveTextContent("Deluxe");

    await user.click(select);
    await user.click(screen.getByRole("option", { name: "Family Sky Villa" }));
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Đã lưu phòng P.201.")).toBeInTheDocument();
    expect(sent).toMatchObject({ roomType: "family-sky-villa" });
  });

  // Test này kiểm tra nút Lưu chỉ bật khi form có thay đổi so với giá trị ban đầu.
  it("nút Lưu tắt khi chưa đổi gì, bật khi có thay đổi", async () => {
    const user = userEvent.setup();
    useFixtures();

    renderRooms();
    const form = await openEditRoom(user);
    const save = within(form).getByRole("button", { name: "Lưu" });

    expect(save).toBeDisabled();

    await user.type(within(form).getByLabelText("Tên phòng"), "x");

    expect(save).toBeEnabled();
  });

  // Test này kiểm tra không gửi khi phòng bán combo giờ mà thiếu giá thêm giờ.
  it("không gửi khi có combo giờ mà bỏ trống giá thêm giờ", async () => {
    const user = userEvent.setup();
    const put = vi.fn(() => HttpResponse.json(ROOM_BODY));
    useFixtures(put);

    renderRooms();
    const form = await openEditRoom(user);

    await user.clear(within(form).getByLabelText("Thêm 1 giờ"));
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(
      await within(form).findByText("Có combo theo giờ thì phải nhập giá thêm giờ."),
    ).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it("lưu thành công thì đóng form và báo toast thành công", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    useFixtures(async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json({ ...ROOM_BODY, nightPrice: 500000 });
    });

    renderRooms();
    const form = await openEditRoom(user);

    const night = within(form).getByLabelText("Ngày (14h–12h)");
    await user.clear(night);
    await user.type(night, "500.000");
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Đã lưu phòng P.201.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent).toMatchObject({
      nightPrice: 500000,
      comboPrices: { twoHours: 390000, extraHour: 80000 },
    });
  });

  // Test này kiểm tra lỗi từ API: form vẫn mở, người dùng sửa được và gửi lại.
  it("lỗi từ API thì giữ form mở và báo toast lỗi", async () => {
    const user = userEvent.setup();
    useFixtures(() => HttpResponse.json({ title: "lỗi" }, { status: 500 }));

    renderRooms();
    const form = await openEditRoom(user);

    await user.type(within(form).getByLabelText("Tên phòng"), " mới");
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(
      await screen.findByText("Không lưu được. Kiểm tra lại các giá trị rồi thử lại."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(form).getByRole("button", { name: "Lưu" })).toBeEnabled();
  });

  it("ẩn phòng bằng cách bỏ chọn hiện phòng, không xóa", async () => {
    const user = userEvent.setup();
    let sent: unknown;
    useFixtures(async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json({ ...ROOM_BODY, isActive: false });
    });

    renderRooms();
    const form = await openEditRoom(user);

    await user.click(within(form).getByRole("checkbox", { name: "Hiện phòng cho khách" }));
    await user.click(within(form).getByRole("button", { name: "Lưu" }));

    expect(await screen.findByText("Đã lưu phòng P.201.")).toBeInTheDocument();
    expect(sent).toMatchObject({ isActive: false });
  });

  it("lưu cơ sở thành công thì báo toast và đóng hộp thoại", async () => {
    const user = userEvent.setup();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json(BRANCHES_BODY)),
      http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
      http.put(BRANCH, () => HttpResponse.json({ ...BRANCHES_BODY.items[0], name: "Hồ Tây mới" })),
    );

    renderRooms();
    await user.click(await screen.findByRole("button", { name: "Sửa Hồ Tây" }));
    const form = await screen.findByRole("form", { name: "Sửa cơ sở Hồ Tây" });

    const save = within(form).getByRole("button", { name: "Lưu" });
    expect(save).toBeDisabled();

    await user.type(within(form).getByLabelText("Tên cơ sở"), " mới");
    await user.click(save);

    expect(await screen.findByText("Đã lưu cơ sở Hồ Tây mới.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
