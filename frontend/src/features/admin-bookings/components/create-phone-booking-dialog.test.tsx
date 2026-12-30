import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setDesktopViewport } from "@/testing/browser-apis";
import { mockServer } from "@/testing/mock-server";

import { CreatePhoneBookingDialog } from "./create-phone-booking-dialog";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const ROOMS = "http://localhost:3000/api/v1/rooms";
const CREATE = "http://localhost:3000/api/v1/admin/bookings";
const ROOM = "http://localhost:3000/api/v1/rooms/:slug";
const BRANCHES = [{ slug: "ho-tay", name: "Hồ Tây" }];

const ALL_COMBOS = {
  twoHours: 390000,
  threeHours: null,
  fourHours: 510000,
  sixHours: null,
  sevenHours: 760000,
  overnight: 810000,
  extraHour: 80000,
};
const NO_COMBOS = {
  twoHours: null,
  threeHours: null,
  fourHours: null,
  sixHours: null,
  sevenHours: null,
  overnight: null,
  extraHour: null,
};

/** Chi tiết phòng: form chỉ đọc giá combo để biết phòng bán kiểu nào. */
const roomDetail = (comboPrices: object) =>
  http.get(ROOM, () => HttpResponse.json({ comboPrices }));

const ROOMS_BODY = {
  items: [{ slug: "phong-ban-cong", code: "P.201", name: "P.201 Ban Công" }],
  page: 1,
  pageSize: 8,
  total: 1,
  availableTotal: null,
};

beforeEach(() => {
  replace.mockClear();
  // Cố định "hôm nay" là 18/12/2026 theo giờ Việt Nam để lịch mở đúng tháng.
  vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2026-12-18T03:00:00Z") });
  setDesktopViewport(true);
});

afterEach(() => {
  vi.useRealTimers();
});

function renderDialog() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CreatePhoneBookingDialog branches={BRANCHES} />
    </QueryClientProvider>,
  );
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "+ Tạo đơn cho khách gọi điện" }));

  return screen.findByRole("dialog", { name: "Tạo đơn cho khách gọi điện" });
}

describe("CreatePhoneBookingDialog", () => {
  it("không gửi khi chưa chọn phòng và ngày", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const create = vi.fn(() =>
      HttpResponse.json({ code: "HH-K7P2QM", status: "pending" }, { status: 201 }),
    );
    mockServer.use(
      http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
      roomDetail(ALL_COMBOS),
      http.post(CREATE, create),
    );

    renderDialog();
    const dialog = await openDialog(user);

    await user.click(within(dialog).getByRole("button", { name: "Tạo đơn" }));

    expect(await within(dialog).findByText("Chọn phòng.")).toBeInTheDocument();
    expect(within(dialog).getByText("Chọn ngày nhận phòng.")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("gửi đơn theo đêm không email và hiện mã đơn chờ duyệt", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    let sent: unknown;
    mockServer.use(
      http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
      roomDetail(ALL_COMBOS),
      http.post(CREATE, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json({ code: "HH-K7P2QM", status: "pending" }, { status: 201 });
      }),
    );

    renderDialog();
    const dialog = await openDialog(user);

    await user.click(within(dialog).getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));

    await user.click(within(dialog).getByRole("button", { name: /Ngày nhận phòng/ }));
    await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 12 năm 2026/ }));
    await user.click(within(dialog).getByRole("button", { name: /Ngày trả phòng/ }));
    await user.click(await screen.findByRole("button", { name: /ngày 22 tháng 12 năm 2026/ }));

    await user.type(within(dialog).getByLabelText("Họ tên khách"), "Nguyễn Văn A");
    await user.type(within(dialog).getByLabelText("Số điện thoại"), "0900000000");
    await user.click(within(dialog).getByRole("button", { name: "Tạo đơn" }));

    expect(await within(dialog).findByRole("status")).toHaveTextContent(
      "Đã tạo đơn HH-K7P2QM, đang chờ duyệt.",
    );
    expect(sent).toMatchObject({
      roomSlug: "phong-ban-cong",
      stay: { kind: "night", checkIn: "2026-12-20", checkOut: "2026-12-22" },
      guests: 2,
      guest: { name: "Nguyễn Văn A", phone: "0900000000", notes: null },
    });
    expect((sent as { idempotencyKey: string }).idempotencyKey.length).toBeGreaterThanOrEqual(8);
  });

  it("báo khoảng đã kín khi API trả 409", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockServer.use(
      http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
      roomDetail(ALL_COMBOS),
      http.post(CREATE, () =>
        HttpResponse.json({ title: "Conflict", status: 409 }, { status: 409 }),
      ),
    );

    renderDialog();
    const dialog = await openDialog(user);

    await user.click(within(dialog).getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));
    await user.click(within(dialog).getByRole("button", { name: /Ngày nhận phòng/ }));
    await user.click(await screen.findByRole("button", { name: /ngày 20 tháng 12 năm 2026/ }));
    await user.click(within(dialog).getByRole("button", { name: /Ngày trả phòng/ }));
    await user.click(await screen.findByRole("button", { name: /ngày 22 tháng 12 năm 2026/ }));
    await user.type(within(dialog).getByLabelText("Họ tên khách"), "Nguyễn Văn A");
    await user.type(within(dialog).getByLabelText("Số điện thoại"), "0900000000");
    await user.click(within(dialog).getByRole("button", { name: "Tạo đơn" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Khoảng này đã kín hoặc đã khóa. Chọn phòng hoặc ngày khác.",
    );
  });

  it.each([
    { name: "chỉ có giá ngày", prices: NO_COMBOS, offered: [] },
    {
      name: "không bán combo giờ",
      prices: { ...NO_COMBOS, overnight: 920000 },
      offered: ["Theo ngày", "Combo đêm"],
    },
  ])("phòng $name: chỉ cho chọn kiểu đặt phòng bán", async ({ prices, offered }) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockServer.use(
      http.get(ROOMS, () => HttpResponse.json(ROOMS_BODY)),
      roomDetail(prices),
    );

    renderDialog();
    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole("button", { name: "Combo giờ" }));

    await user.click(within(dialog).getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));

    // Đang chọn "Combo giờ" mà phòng không bán thì về đặt theo ngày.
    expect(
      await within(dialog).findByRole("button", { name: /Ngày nhận phòng/ }),
    ).toBeInTheDocument();
    for (const label of ["Theo ngày", "Combo giờ", "Combo đêm"]) {
      const option = within(dialog).queryByRole("button", { name: label });
      expect(option !== null).toBe((offered as string[]).includes(label));
    }
  });

  it("ô phòng khóa và báo đang tải cho tới khi có danh sách", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const gate = Promise.withResolvers<void>();
    mockServer.use(
      http.get(ROOMS, async () => {
        await gate.promise;

        return HttpResponse.json(ROOMS_BODY);
      }),
    );

    renderDialog();
    const dialog = await openDialog(user);
    const room = within(dialog).getByRole("combobox", { name: "Phòng" });
    // Một cơ sở thì form đã chọn sẵn, nên danh sách phòng đang được tải ngay khi mở.
    expect(room).toBeDisabled();
    expect(room).toHaveTextContent("Đang tải phòng…");

    gate.resolve();
    await waitFor(() => expect(room).toBeEnabled());
    expect(room).toHaveTextContent("Chọn phòng");
  });
});
