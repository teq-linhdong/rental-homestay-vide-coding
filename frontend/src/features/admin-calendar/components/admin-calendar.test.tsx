import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ui/toast";
import type { CalendarStatus } from "@/features/admin-calendar/utils/calendar-filter";
import { setDesktopViewport } from "@/testing/browser-apis";
import { mockServer } from "@/testing/mock-server";

import { AdminCalendar } from "./admin-calendar";

const { replace, push } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const BRANCHES = "http://localhost:3000/api/v1/branches";
const CALENDAR = "http://localhost:3000/api/v1/admin/calendar";
const BLOCKS = "http://localhost:3000/api/v1/admin/rooms/:slug/blocks";
const BLOCK_BY_ID = "http://localhost:3000/api/v1/admin/room-blocks/:id";

const CALENDAR_BODY = {
  from: "2027-01-04",
  to: "2027-01-11",
  branch: { slug: "ho-tay", name: "Hồ Tây" },
  rooms: [
    {
      slug: "phong-ban-cong",
      name: "P.201 Ban Công",
      items: [
        {
          kind: "booking",
          startAt: "2027-01-05T07:00:00Z",
          endAt: "2027-01-07T05:00:00Z",
          bookingCode: "HH-K7P2QM",
          status: "pending",
        },
        {
          kind: "block",
          startAt: "2027-01-08T07:00:00Z",
          endAt: "2027-01-08T10:00:00Z",
          blockId: 7,
          reason: "Sửa điều hòa",
        },
      ],
    },
  ],
};

function renderCalendar(statuses: CalendarStatus[] = []) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AdminCalendar search={{ branch: "ho-tay", week: "2027-01-04", statuses }} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("AdminCalendar", () => {
  it("hiện đơn và khóa đúng ngày trong tuần", async () => {
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
    );

    renderCalendar();

    expect(
      await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-06: đơn HH-K7P2QM")).toBeInTheDocument();
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-08: đã khóa 14–17")).toBeInTheDocument();
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-07: trống")).toBeInTheDocument();
  });

  it("hiện đủ mọi đơn và khóa trong cùng một ngày, theo thứ tự giờ, kèm khung giờ", async () => {
    const items = [
      {
        kind: "booking",
        startAt: "2027-01-05T07:00:00Z",
        endAt: "2027-01-05T10:00:00Z",
        bookingCode: "HH-CHIEU2",
        status: "pending",
      },
      {
        kind: "booking",
        startAt: "2027-01-05T01:00:00Z",
        endAt: "2027-01-05T03:00:00Z",
        bookingCode: "HH-SANG22",
        status: "confirmed",
      },
      {
        kind: "block",
        startAt: "2027-01-05T15:00:00Z",
        endAt: "2027-01-05T17:00:00Z",
        blockId: 9,
        reason: "Dọn phòng",
      },
    ];
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () =>
        HttpResponse.json({
          ...CALENDAR_BODY,
          rooms: [{ slug: "phong-ban-cong", name: "P.201 Ban Công", items }],
        }),
      ),
    );

    renderCalendar();

    const morning = await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-SANG22 08–10");
    const afternoon = screen.getByLabelText("P.201 Ban Công 2027-01-05: đơn HH-CHIEU2 14–17");
    const block = screen.getByRole("button", { name: "P.201 Ban Công 2027-01-05: đã khóa 22–24" });

    expect(within(morning).getByText("HH-SANG22")).toBeInTheDocument();
    // Khung giờ và mã đơn là hai dòng riêng, mã không bị ngắt giữa chừng.
    expect(within(afternoon).getByText("14–17")).toBeInTheDocument();
    expect(within(afternoon).getByText("HH-CHIEU2")).toHaveClass("whitespace-nowrap");
    expect(within(block).getByText("22–24")).toBeInTheDocument();
    expect(within(block).getByText("Đã khóa")).toHaveClass("whitespace-nowrap");
    expect(morning.compareDocumentPosition(afternoon)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(afternoon.compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-06: trống")).toBeInTheDocument();
  });

  it("lọc trạng thái: ẩn phòng không khớp và làm mờ mục khác trạng thái", async () => {
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () =>
        HttpResponse.json({
          ...CALENDAR_BODY,
          rooms: [...CALENDAR_BODY.rooms, { slug: "p-105", name: "P.105", items: [] }],
        }),
      ),
    );

    renderCalendar(["cho-duyet"]);

    const pending = await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM");
    expect(pending).not.toHaveClass("opacity-25");
    expect(
      screen.getByRole("button", { name: "P.201 Ban Công 2027-01-08: đã khóa 14–17" }),
    ).toHaveClass("opacity-25");
    // Form khóa vẫn liệt kê mọi phòng, nên chỉ kiểm tra ô trên lưới.
    expect(screen.queryByLabelText("P.105 2027-01-05: trống")).not.toBeInTheDocument();
  });

  it("không phòng nào khớp bộ lọc thì báo rõ", async () => {
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
    );

    renderCalendar(["da-xac-nhan"]);

    expect(
      await screen.findByText("Không có phòng nào khớp bộ lọc trong tuần này."),
    ).toBeInTheDocument();
  });

  it("bấm nút lọc thì ghi lên URL, giữ cơ sở và tuần; đổi tuần vẫn giữ bộ lọc", async () => {
    const user = userEvent.setup();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
    );

    renderCalendar(["cho-duyet"]);
    const base = "/admin/lich?co-so=ho-tay&tuan=2027-01-04";

    expect(screen.getByRole("button", { name: "Chờ duyệt" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Trống" }));
    expect(push).toHaveBeenLastCalledWith(`${base}&trang-thai=cho-duyet%2Ctrong`, {
      scroll: false,
    });
    await user.click(screen.getByRole("button", { name: "Bỏ lọc" }));
    expect(push).toHaveBeenLastCalledWith(base, { scroll: false });
    expect(screen.getByRole("link", { name: "Tuần sau ›" })).toHaveAttribute(
      "href",
      "/admin/lich?co-so=ho-tay&tuan=2027-01-11&trang-thai=cho-duyet",
    );
  });

  it("không gửi khóa khi chưa chọn phòng", async () => {
    const posted = vi.fn();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.post(BLOCKS, () => {
        posted();
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderCalendar();
    await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM");

    fireEvent.click(screen.getByRole("button", { name: "Khóa" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Chọn phòng cần khóa.");
    await waitFor(() => expect(posted).not.toHaveBeenCalled());
  });

  it("khóa theo khung giờ gửi ngày, giờ bắt đầu và số giờ", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2027-01-04T03:00:00Z") });
    setDesktopViewport(true);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    let sent: unknown;
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.post(BLOCKS, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderCalendar();
    await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM");

    await user.click(screen.getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));
    await user.click(screen.getByRole("button", { name: "Khung giờ" }));

    await user.click(screen.getByRole("button", { name: "Ngày" }));
    await user.click(await screen.findByRole("button", { name: /ngày 8 tháng 01 năm 2027/ }));

    const hours = screen.getByLabelText("Số giờ");
    await user.clear(hours);
    await user.type(hours, "3");
    await user.type(screen.getByLabelText("Lý do"), "Sửa điều hòa");
    await user.click(screen.getByRole("button", { name: "Khóa" }));

    await waitFor(() =>
      expect(sent).toEqual({
        stay: { kind: "hour", date: "2027-01-08", startHour: 10, hours: 3 },
        reason: "Sửa điều hòa",
      }),
    );
    vi.useRealTimers();
  });

  it("khóa thành công thì hiện toast và reset form", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2027-01-04T03:00:00Z") });
    setDesktopViewport(true);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.post(BLOCKS, () => HttpResponse.json({}, { status: 201 })),
    );

    renderCalendar();
    await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM");

    await user.click(screen.getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));
    await user.click(screen.getByRole("button", { name: "Khung giờ" }));
    await user.click(screen.getByRole("button", { name: "Ngày" }));
    await user.click(await screen.findByRole("button", { name: /ngày 8 tháng 01 năm 2027/ }));
    await user.type(screen.getByLabelText("Lý do"), "Sửa điều hòa");
    await user.click(screen.getByRole("button", { name: "Khóa" }));

    expect(await screen.findByText("Đã khóa.")).toBeInTheDocument();
    expect(screen.getByLabelText("Lý do")).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Phòng" })).toHaveTextContent("Chọn phòng");
    vi.useRealTimers();
  });

  it("khóa thất bại thì hiện toast lỗi và giữ nguyên form", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2027-01-04T03:00:00Z") });
    setDesktopViewport(true);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.post(BLOCKS, () => HttpResponse.json({}, { status: 500 })),
    );

    renderCalendar();
    await screen.findByLabelText("P.201 Ban Công 2027-01-05: đơn HH-K7P2QM");

    await user.click(screen.getByRole("combobox", { name: "Phòng" }));
    await user.click(await screen.findByRole("option", { name: "P.201 Ban Công" }));
    await user.click(screen.getByRole("button", { name: "Khung giờ" }));
    await user.click(screen.getByRole("button", { name: "Ngày" }));
    await user.click(await screen.findByRole("button", { name: /ngày 8 tháng 01 năm 2027/ }));
    await user.type(screen.getByLabelText("Lý do"), "Sửa điều hòa");
    await user.click(screen.getByRole("button", { name: "Khóa" }));

    expect(await screen.findByText("Không khóa được. Thử lại sau.")).toBeInTheDocument();
    expect(screen.getByLabelText("Lý do")).toHaveValue("Sửa điều hòa");
    expect(screen.getByRole("combobox", { name: "Phòng" })).toHaveTextContent("P.201 Ban Công");
    vi.useRealTimers();
  });

  it("mở lại thành công thì hiện toast và bỏ chọn khóa", async () => {
    setDesktopViewport(true);
    const user = userEvent.setup();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.delete(BLOCK_BY_ID, () => new HttpResponse(null, { status: 204 })),
    );

    renderCalendar();
    await user.click(
      await screen.findByRole("button", { name: "P.201 Ban Công 2027-01-08: đã khóa 14–17" }),
    );
    await user.click(screen.getByRole("button", { name: "Mở lại" }));

    expect(await screen.findByText("Đã mở lại.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mở lại" })).toBeDisabled();
  });

  it("mở lại thất bại thì hiện toast lỗi và giữ khóa đang chọn", async () => {
    setDesktopViewport(true);
    const user = userEvent.setup();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.delete(BLOCK_BY_ID, () => HttpResponse.json({}, { status: 500 })),
    );

    renderCalendar();
    await user.click(
      await screen.findByRole("button", { name: "P.201 Ban Công 2027-01-08: đã khóa 14–17" }),
    );
    await user.click(screen.getByRole("button", { name: "Mở lại" }));

    expect(await screen.findByText("Không mở lại được. Thử lại sau.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mở lại" })).toBeEnabled();
  });

  it("hiện vùng chờ tới khi lịch về", async () => {
    const gate = Promise.withResolvers<void>();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, async () => {
        await gate.promise;

        return HttpResponse.json(CALENDAR_BODY);
      }),
    );

    renderCalendar();

    expect(screen.getByText("Đang tải lịch")).toBeInTheDocument();
    gate.resolve();
    await screen.findByLabelText("P.201 Ban Công 2027-01-07: trống");
    expect(screen.queryByText("Đang tải lịch")).not.toBeInTheDocument();
  });

  it("đang mở lại thì khóa cả hai nút và chỉ gửi một lần", async () => {
    const user = userEvent.setup();
    const gate = Promise.withResolvers<void>();
    const remove = vi.fn(async () => {
      await gate.promise;

      return new HttpResponse(null, { status: 204 });
    });
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, () => HttpResponse.json(CALENDAR_BODY)),
      http.delete(BLOCK_BY_ID, remove),
    );

    renderCalendar();

    await user.click(
      await screen.findByRole("button", { name: "P.201 Ban Công 2027-01-08: đã khóa 14–17" }),
    );
    const unblock = screen.getByRole("button", { name: "Mở lại" });
    const block = screen.getByRole("button", { name: "Khóa" });
    await user.click(unblock);
    expect(unblock).toBeDisabled();
    expect(block).toBeDisabled();
    await user.click(unblock);

    gate.resolve();
    await waitFor(() => expect(block).toBeEnabled());
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("ô phòng của form khóa bị khóa tới khi có danh sách phòng", async () => {
    const gate = Promise.withResolvers<void>();
    mockServer.use(
      http.get(BRANCHES, () => HttpResponse.json([{ slug: "ho-tay", name: "Hồ Tây" }])),
      http.get(CALENDAR, async () => {
        await gate.promise;

        return HttpResponse.json(CALENDAR_BODY);
      }),
    );

    renderCalendar();
    const room = screen.getByRole("combobox", { name: "Phòng" });
    // Chờ danh sách cơ sở về, để ô còn khóa chỉ vì chưa có danh sách phòng.
    await waitFor(() => expect(screen.queryAllByText("Hồ Tây").length).toBeGreaterThan(0));
    expect(room).toBeDisabled();
    expect(room).toHaveTextContent("Đang tải phòng…");

    gate.resolve();
    await waitFor(() => expect(room).toBeEnabled());
  });
});
