import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RoomListSearch } from "@/features/rooms/utils/room-search";

import { AmenityFilter } from "./amenity-filter";
import { RoomListError } from "./room-list-error";
import { RoomSortSelect } from "./room-sort-select";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
});

const search: RoomListSearch = {
  checkIn: "2026-12-20",
  checkOut: "2026-12-22",
  guests: 2,
  price: undefined,
  amenities: ["ban-cong"],
  sort: "gia-tang",
};

const amenities = [
  { slug: "ban-cong", label: "Ban công" },
  { slug: "bon-tam", label: "Bồn tắm" },
];

describe("AmenityFilter", () => {
  it("đánh dấu nhãn đang chọn", () => {
    render(<AmenityFilter amenities={amenities} search={search} />);

    expect(screen.getByRole("button", { name: "Ban công" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Bồn tắm" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Tất cả" })).toHaveAttribute("aria-pressed", "false");
  });

  it("thêm nhãn vào URL, giữ nguyên ngày và số khách, không cuộn lên đầu", async () => {
    const user = userEvent.setup();
    render(<AmenityFilter amenities={amenities} search={search} />);

    await user.click(screen.getByRole("button", { name: "Bồn tắm" }));

    expect(push).toHaveBeenCalledWith(
      "/phong?nhan=2026-12-20&tra=2026-12-22&khach=2&tien-nghi=ban-cong,bon-tam",
      { scroll: false },
    );
  });

  it("bỏ nhãn đang chọn, và Tất cả bỏ hết nhãn", async () => {
    const user = userEvent.setup();
    render(<AmenityFilter amenities={amenities} search={search} />);

    await user.click(screen.getByRole("button", { name: "Ban công" }));
    expect(push).toHaveBeenLastCalledWith("/phong?nhan=2026-12-20&tra=2026-12-22&khach=2", {
      scroll: false,
    });

    await user.click(screen.getByRole("button", { name: "Tất cả" }));
    expect(push).toHaveBeenLastCalledWith("/phong?nhan=2026-12-20&tra=2026-12-22&khach=2", {
      scroll: false,
    });
  });
});

describe("RoomSortSelect", () => {
  it("đổi cách sắp xếp trên URL", async () => {
    const user = userEvent.setup();
    render(<RoomSortSelect search={search} />);

    await user.click(screen.getByRole("combobox", { name: "Sắp xếp" }));
    await user.click(await screen.findByRole("option", { name: "Giá cao trước" }));

    expect(push).toHaveBeenCalledWith(
      "/phong?nhan=2026-12-20&tra=2026-12-22&khach=2&tien-nghi=ban-cong&xep=gia-giam",
      { scroll: false },
    );
  });
});

it("RoomListError: bấm Thử lại thì gọi lại", async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  render(<RoomListError onRetry={onRetry} />);

  expect(screen.getByRole("alert")).toHaveTextContent("Không tải được danh sách phòng");
  await user.click(screen.getByRole("button", { name: "Thử lại" }));

  expect(onRetry).toHaveBeenCalledOnce();
});
