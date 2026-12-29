import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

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
  fourHours: 510000,
  sevenHours: 760000,
  overnight: 810000,
  extraHour: 80000,
};

function renderPanel({
  defaultKind = "night",
  bookedHours = {},
}: { defaultKind?: StayKind; bookedHours?: BookedHours } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <RoomBookingProvider
        roomSlug="phong-ban-cong"
        nightlyPriceFrom={450000}
        hourlyPriceFrom={390000}
        comboPrices={COMBO_PRICES}
        checkInTime="14:00"
        checkOutTime="12:00"
        maxGuests={2}
        bookedNights={[]}
        hourly={HOURLY}
        bookedHours={bookedHours}
        unavailable={null}
        defaultKind={defaultKind}
        defaultRange={{ from: "2026-12-24", to: "2026-12-26" }}
        defaultSlot={
          defaultKind === "hour" ? { date: "2099-12-20", startHour: 14, hours: 4 } : undefined
        }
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
});
