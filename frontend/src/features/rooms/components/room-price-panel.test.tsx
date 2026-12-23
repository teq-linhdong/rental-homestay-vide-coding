import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { mockServer } from "@/testing/mock-server";
import { formatVnd } from "@/utils/format";

import { RoomBookingProvider } from "./room-booking-provider";
import { RoomPricePanel } from "./room-price-panel";

const QUOTE = "http://localhost:3000/api/v1/rooms/phong-ban-cong/quote";
const HOURLY = {
  openHour: 8,
  closeHour: 22,
  minHours: 2,
  firstHourPrice: 130000,
  nextHourPrice: 64000,
};

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <RoomBookingProvider
        roomSlug="phong-ban-cong"
        nightlyPriceFrom={450000}
        hourlyPriceFrom={160000}
        maxGuests={2}
        bookedNights={[]}
        hourly={HOURLY}
        bookedHours={{}}
        unavailable={null}
        defaultKind="night"
        defaultRange={{ from: "2026-12-24", to: "2026-12-26" }}
        defaultSlot={undefined}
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
});
