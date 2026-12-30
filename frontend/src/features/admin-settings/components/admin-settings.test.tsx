import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

import { AdminSettings } from "./admin-settings";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

const SETTINGS = "http://localhost:3000/api/v1/admin/settings";
const SETTING = "http://localhost:3000/api/v1/admin/settings/:key";

const SETTINGS_BODY = {
  items: [
    {
      key: "hourly_open_hour",
      value: "8",
      description: "Giờ mở cửa",
      updatedAt: "2026-12-24T00:00:00Z",
    },
    {
      key: "hourly_close_hour",
      value: "22",
      description: "Giờ đóng cửa",
      updatedAt: "2026-12-24T00:00:00Z",
    },
    {
      key: "khoa_la",
      value: "1",
      description: "Khóa không quản lý",
      updatedAt: "2026-12-24T00:00:00Z",
    },
  ],
};

/** Dòng của một cấu hình: cả ô nhập, nút Lưu và thông báo nằm trong thẻ li. */
async function rowFor(label: string): Promise<HTMLElement> {
  const form = await screen.findByRole("form", { name: label });
  const item = form.closest("li");
  if (!item) throw new Error(`không thấy dòng của ${label}`);

  return item;
}

function renderSettings() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AdminSettings />
    </QueryClientProvider>,
  );
}

describe("AdminSettings", () => {
  it("hiện các cấu hình quản lý được và bỏ khóa lạ", async () => {
    mockServer.use(http.get(SETTINGS, () => HttpResponse.json(SETTINGS_BODY)));

    renderSettings();

    expect(await screen.findByRole("textbox", { name: "Giờ đóng cửa thuê theo giờ" })).toHaveValue(
      "22",
    );
    expect(screen.queryByText("khoa_la")).not.toBeInTheDocument();
  });

  it("không gửi khi giá trị nằm ngoài khoảng cho phép", async () => {
    const user = userEvent.setup();
    const put = vi.fn(() => HttpResponse.json({}));
    mockServer.use(
      http.get(SETTINGS, () => HttpResponse.json(SETTINGS_BODY)),
      http.put(SETTING, put),
    );

    renderSettings();

    const row = await rowFor("Giờ đóng cửa thuê theo giờ");
    const input = within(row).getByRole("textbox");
    await user.clear(input);
    await user.type(input, "25");
    await user.click(within(row).getByRole("button", { name: "Lưu" }));

    expect(await within(row).findByRole("alert")).toHaveTextContent("Nhập từ 0 đến 24.");
    expect(put).not.toHaveBeenCalled();
  });

  it("lưu và cảnh báo các đơn theo giờ nằm ngoài khung mới, không chặn", async () => {
    const user = userEvent.setup();
    let sentValue: string | undefined;
    mockServer.use(
      http.get(SETTINGS, () => HttpResponse.json(SETTINGS_BODY)),
      http.put(SETTING, async ({ request }) => {
        const body = (await request.json()) as { value: string };
        sentValue = body.value;

        return HttpResponse.json({
          setting: { ...SETTINGS_BODY.items[1], value: body.value },
          affectedBookings: [{ code: "HH-M3QX8D", roomName: "P.201 Ban Công", status: "pending" }],
        });
      }),
    );

    renderSettings();

    const row = await rowFor("Giờ đóng cửa thuê theo giờ");
    const input = within(row).getByRole("textbox");
    await user.clear(input);
    await user.type(input, "21");
    await user.click(within(row).getByRole("button", { name: "Lưu" }));

    expect(await within(row).findByRole("status")).toHaveTextContent("Đã lưu.");
    expect(sentValue).toBe("21");
    expect(within(row).getByRole("alert")).toHaveTextContent("HH-M3QX8D");
    expect(within(row).getByRole("alert")).toHaveTextContent("P.201 Ban Công");
  });

  it("đang lưu thì khóa nút, bấm lại không gửi thêm, xong thì mở lại", async () => {
    const user = userEvent.setup();
    const gate = Promise.withResolvers<void>();
    const put = vi.fn(async () => {
      await gate.promise;

      return HttpResponse.json({ setting: SETTINGS_BODY.items[1], affectedBookings: [] });
    });
    mockServer.use(
      http.get(SETTINGS, () => HttpResponse.json(SETTINGS_BODY)),
      http.put(SETTING, put),
    );

    renderSettings();

    const row = await rowFor("Giờ đóng cửa thuê theo giờ");
    const button = within(row).getByRole("button", { name: "Lưu" });
    await user.click(button);
    expect(button).toBeDisabled();
    await user.click(button);

    gate.resolve();
    expect(await within(row).findByRole("status")).toHaveTextContent("Đã lưu.");
    expect(button).toBeEnabled();
    expect(put).toHaveBeenCalledTimes(1);
  });
});
