import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { ComboPrices } from "@/features/rooms/types/room";
import type { StayKind } from "@/features/rooms/utils/room-search";
import { mockServer } from "@/testing/mock-server";
import { formatVnd } from "@/utils/format";
import type { BookedHours } from "@/utils/hourly";

import { RoomBookingProvider } from "./room-booking-provider";
import { RoomPricePanel } from "./room-price-panel";

const QUOTE = "http://localhost:3000/api/v1/rooms/phong-ban-cong/quote";
const HOURLY = { openHour: 8, closeHour: 22, minHours: 2 };
const COMBO_PRICES = {
  twoHours: 390000,
  threeHours: null,
  fourHours: 510000,
  sixHours: null,
  sevenHours: 760000,
  overnight: 810000,
  extraHour: 80000,
};

// Phòng chỉ bán 3h, 6h và đêm.
const THREE_SIX_PRICES: ComboPrices = {
  twoHours: null,
  threeHours: 610000,
  fourHours: null,
  sixHours: 870000,
  sevenHours: null,
  overnight: 920000,
  extraHour: 90000,
};

const DAY_ONLY_PRICES: ComboPrices = {
  twoHours: null,
  threeHours: null,
  fourHours: null,
  sixHours: null,
  sevenHours: null,
  overnight: null,
  extraHour: null,
};

function renderPanel({
  defaultKind = "night",
  bookedHours = {},
  comboPrices = COMBO_PRICES,
  hours = 4,
  startHour = 14,
}: {
  defaultKind?: StayKind;
  bookedHours?: BookedHours;
  comboPrices?: ComboPrices;
  hours?: number;
  startHour?: number;
} = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <RoomBookingProvider
        roomSlug="phong-ban-cong"
        nightlyPriceFrom={450000}
        hourlyPriceFrom={390000}
        hourlyFromHours={2}
        comboPrices={comboPrices}
        checkInTime="14:00"
        checkOutTime="12:00"
        maxGuests={2}
        bookedNights={[]}
        hourly={HOURLY}
        bookedHours={bookedHours}
        unavailable={null}
        defaultKind={defaultKind}
        defaultRange={{ from: "2026-12-24", to: "2026-12-26" }}
        defaultSlot={defaultKind === "hour" ? { date: "2099-12-20", startHour, hours } : undefined}
        defaultCombo={defaultKind === "hour" ? "2h" : undefined}
        defaultOvernightDate={defaultKind === "overnight" ? "2099-12-20" : undefined}
        defaultGuests={2}
      >
        <RoomPricePanel />
      </RoomBookingProvider>
    </QueryClientProvider>,
  );
}

describe("RoomPricePanel", () => {
  it("hiện tổng tiền do API báo giá, không tự tính", async () => {
    mockServer.use(
      http.get(QUOTE, () =>
        HttpResponse.json({
          kind: "night",
          checkIn: "2026-12-24",
          checkOut: "2026-12-26",
          nights: 2,
          totalPrice: 970000,
          lines: [],
        }),
      ),
    );

    renderPanel();

    expect(await screen.findByText(formatVnd(970000))).toBeInTheDocument();
    expect(screen.getByText("Tổng 2 đêm")).toBeInTheDocument();
  });

  it("báo đang tính giá khi chờ API", () => {
    mockServer.use(http.get(QUOTE, () => new Promise(() => {})));

    renderPanel();

    expect(screen.getByRole("status", { name: "" })).toHaveTextContent("Đang tính giá");
  });

  it("báo khoảng vừa có khách khi API trả 409, và không hiện giá", async () => {
    mockServer.use(
      http.get(QUOTE, () =>
        HttpResponse.json(
          { type: "about:blank", title: "Conflict", status: 409 },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    renderPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent("vừa có khách");
    expect(screen.queryByText(/₫/)).not.toBeInTheDocument();
  });

  it("báo lỗi khi mạng lỗi, không hiện giá cũ hay giá giả", async () => {
    mockServer.use(http.get(QUOTE, () => HttpResponse.error()));

    renderPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa tính được giá");
    expect(screen.queryByText(/₫/)).not.toBeInTheDocument();
  });

  it("combo theo giờ: báo giá rẻ hơn combo đã chọn và số tiền tiết kiệm API trả", async () => {
    let url: URL | undefined;
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({
          kind: "hour",
          date: "2099-12-20",
          startHour: 14,
          hours: 4,
          totalPrice: 510000,
          appliedCombo: "4h",
          extraHours: 0,
          chosenPrice: 550000,
        });
      }),
    );

    renderPanel({ defaultKind: "hour" });

    expect(await screen.findByText(/Đã áp giá/)).toHaveTextContent(
      "Đã áp giá Combo 4h vì rẻ hơn Combo 2h + 2 giờ, tiết kiệm 40.000đ.",
    );
    expect(screen.getByText("14:00 – 18:00 (4 giờ)")).toBeInTheDocument();
    expect(url?.searchParams.get("combo")).toBe("2h");
    expect(url?.searchParams.get("so-gio")).toBe("4");
    expect(screen.getByLabelText("Số giờ thêm")).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: "Gửi yêu cầu đặt phòng" })).toHaveAttribute(
      "href",
      "/dat-phong?phong=phong-ban-cong&kieu=gio&ngay=2099-12-20&tu=14&so-gio=4&combo=2h&khach=2",
    );
  });

  it("bấm thêm giờ thì báo giá lại; chạm giờ đã kín thì nút thêm giờ tắt", async () => {
    const asked: (string | null)[] = [];
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("so-gio"));
        return new Promise(() => {});
      }),
    );
    const user = userEvent.setup();

    renderPanel({ defaultKind: "hour", bookedHours: { "2099-12-20": [19] } });
    await user.click(screen.getByRole("button", { name: "Thêm giờ" }));

    expect(screen.getByLabelText("Số giờ thêm")).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: "Thêm giờ" })).toBeDisabled();
    await vi.waitFor(() => expect(asked).toContain("5"));
  });

  it("combo đêm: báo giá bằng kieu=qua-dem và không có giờ thêm", async () => {
    let url: URL | undefined;
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({ kind: "overnight", date: "2099-12-20", totalPrice: 810000 });
      }),
    );

    renderPanel({ defaultKind: "overnight" });

    expect(await screen.findByText("21:00 20/12 – 09:00 21/12")).toBeInTheDocument();
    expect(url?.search).toBe("?kieu=qua-dem&ngay=2099-12-20");
    expect(screen.queryByRole("button", { name: "Thêm giờ" })).not.toBeInTheDocument();
  });

  it("khách tìm 2h ở phòng bán từ 3h: chọn 3h, giữ 2 giờ và không gửi mã gói", async () => {
    let url: URL | undefined;
    mockServer.use(
      http.get(QUOTE, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({
          kind: "hour",
          date: "2099-12-20",
          startHour: 14,
          hours: 2,
          totalPrice: 610000,
          appliedCombo: "3h",
          extraHours: 0,
          chosenPrice: null,
        });
      }),
    );

    renderPanel({ defaultKind: "hour", comboPrices: THREE_SIX_PRICES, hours: 2 });

    expect(await screen.findByText(/không có combo 2 giờ/)).toHaveTextContent(
      "Phòng này không có combo 2 giờ. Thuê 2 giờ tính giá Combo 3h.",
    );
    expect(screen.getByRole("radio", { name: /Combo 3h/ })).toBeChecked();
    expect(screen.queryByRole("radio", { name: /Combo 2h/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bớt giờ" })).toBeDisabled();
    expect(url?.searchParams.get("so-gio")).toBe("2");
    expect(url?.searchParams.has("combo")).toBe(false);
  });

  it("phòng chỉ có giá ngày: không có nút đổi sang combo", () => {
    mockServer.use(http.get(QUOTE, () => new Promise(() => {})));

    renderPanel({ defaultKind: "hour", comboPrices: DAY_ONLY_PRICES });

    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByText("Combo")).not.toBeInTheDocument();
    expect(screen.getByText(/NHẬN PHÒNG/)).toBeInTheDocument();
  });
});

it("thuê ngắn hơn gói vào cuối ngày: ô giờ nhận vẫn đúng giờ đang báo giá", () => {
  mockServer.use(http.get(QUOTE, () => new Promise(() => {})));

  renderPanel({ defaultKind: "hour", comboPrices: THREE_SIX_PRICES, hours: 2, startHour: 20 });

  expect(screen.getByRole("combobox", { name: "Giờ nhận" })).toHaveTextContent("20:00");
});

it("thuê 2 giờ ở gói 3h: thêm giờ rồi bớt lại được về 2 giờ", async () => {
  const user = userEvent.setup();
  mockServer.use(
    http.get(QUOTE, ({ request }) => {
      const hours = Number(new URL(request.url).searchParams.get("so-gio"));
      return HttpResponse.json({
        kind: "hour",
        date: "2099-12-20",
        startHour: 14,
        hours,
        totalPrice: 610000,
        appliedCombo: "3h",
        extraHours: 0,
        chosenPrice: null,
      });
    }),
  );

  renderPanel({ defaultKind: "hour", comboPrices: THREE_SIX_PRICES, hours: 2 });
  const less = screen.getByRole("button", { name: "Bớt giờ" });
  expect(await screen.findByText("14:00 – 16:00 (2 giờ)")).toBeInTheDocument();
  expect(less).toBeDisabled();

  await user.click(screen.getByRole("button", { name: "Thêm giờ" }));
  expect(await screen.findByText("14:00 – 17:00 (3 giờ)")).toBeInTheDocument();
  await user.click(less);

  expect(await screen.findByText("14:00 – 16:00 (2 giờ)")).toBeInTheDocument();
  expect(less).toBeDisabled();
});
