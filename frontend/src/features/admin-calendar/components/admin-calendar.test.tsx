import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminCalendar } from "./admin-calendar";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const BRANCHES = "http://localhost:3000/api/v1/branches";
const CALENDAR = "http://localhost:3000/api/v1/admin/calendar";
const BLOCKS = "http://localhost:3000/api/v1/admin/rooms/:slug/blocks";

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

function renderCalendar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminCalendar search={{ branch: "ho-tay", week: "2027-01-04" }} />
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
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-08: đã khóa")).toBeInTheDocument();
    expect(screen.getByLabelText("P.201 Ban Công 2027-01-07: trống")).toBeInTheDocument();
  });

  it("không gửi khóa khi thiếu lý do", async () => {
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

    fireEvent.change(screen.getByLabelText("Phòng"), { target: { value: "phong-ban-cong" } });
    fireEvent.change(screen.getByLabelText("Từ ngày"), { target: { value: "2027-01-12" } });
    fireEvent.change(screen.getByLabelText("Đến ngày (không gồm)"), {
      target: { value: "2027-01-13" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Khóa" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Nhập lý do khóa.");
    await waitFor(() => expect(posted).not.toHaveBeenCalled());
  });
});
