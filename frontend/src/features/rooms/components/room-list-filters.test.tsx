import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RoomListSearch } from "@/features/rooms/utils/room-search";

import { RoomFilterBar } from "./room-filter-bar";
import { RoomFilterSidebar } from "./room-filter-sidebar";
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
  roomTypes: [],
  amenities: ["ban-cong"],
  sort: "gia-tang",
};

const amenities = [
  { slug: "ban-cong", label: "Ban công" },
  { slug: "bon-tam", label: "Bồn tắm" },
];

const base = "/phong?nhan=2026-12-20&tra=2026-12-22&khach=2";

describe("RoomFilterSidebar (máy tính)", () => {
  it("đánh dấu bộ lọc đang có trên URL", () => {
    render(<RoomFilterSidebar amenities={amenities} search={search} />);

    expect(screen.getByRole("checkbox", { name: "Ban công" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Bồn tắm" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Mọi mức giá" })).toBeChecked();
  });

  it("chọn tiện nghi hay giá thì đổi URL ngay, giữ ngày và số khách, không cuộn lên đầu", async () => {
    const user = userEvent.setup();
    render(<RoomFilterSidebar amenities={amenities} search={search} />);

    await user.click(screen.getByRole("checkbox", { name: "Bồn tắm" }));
    expect(push).toHaveBeenLastCalledWith(`${base}&tien-nghi=ban-cong,bon-tam`, { scroll: false });

    await user.click(screen.getByRole("radio", { name: "Dưới 500.000đ" }));
    expect(push).toHaveBeenLastCalledWith(`${base}&gia=duoi-500&tien-nghi=ban-cong`, {
      scroll: false,
    });
  });

  it("chọn thêm loại phòng thì URL ghi theo thứ tự của danh sách loại", async () => {
    const user = userEvent.setup();
    render(
      <RoomFilterSidebar amenities={amenities} search={{ ...search, roomTypes: ["premium"] }} />,
    );

    expect(screen.getByRole("checkbox", { name: "Premium" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Deluxe" }));

    expect(push).toHaveBeenLastCalledWith(`${base}&loai=deluxe,premium&tien-nghi=ban-cong`, {
      scroll: false,
    });
  });

  it("Xóa bộ lọc bỏ cả loại phòng", async () => {
    const user = userEvent.setup();
    render(
      <RoomFilterSidebar
        amenities={amenities}
        search={{ ...search, roomTypes: ["deluxe"], amenities: [] }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));

    expect(push).toHaveBeenCalledWith(base, { scroll: false });
  });

  it("Xóa bộ lọc bỏ giá và tiện nghi, giữ ngày và số khách", async () => {
    const user = userEvent.setup();
    render(<RoomFilterSidebar amenities={amenities} search={{ ...search, price: "500-800" }} />);

    await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));

    expect(push).toHaveBeenCalledWith(base, { scroll: false });
  });

  it("không có bộ lọc thì không hiện Xóa bộ lọc", () => {
    render(<RoomFilterSidebar amenities={amenities} search={{ ...search, amenities: [] }} />);

    expect(screen.queryByRole("button", { name: "Xóa bộ lọc" })).not.toBeInTheDocument();
  });
});

describe("RoomFilterBar (điện thoại)", () => {
  it("nút hiện số bộ lọc đang chọn", () => {
    render(<RoomFilterBar amenities={amenities} search={search} />);

    expect(screen.getByRole("button", { name: /Tiện nghi/ })).toHaveAccessibleName(
      /Tiện nghi\s*, đang chọn\s*1/,
    );
    expect(screen.getByRole("button", { name: "Giá" })).toBeInTheDocument();
  });

  it("chỉ đổi URL khi bấm Áp dụng", async () => {
    const user = userEvent.setup();
    render(<RoomFilterBar amenities={amenities} search={search} />);

    await user.click(screen.getByRole("button", { name: /Tiện nghi/ }));
    const sheet = await screen.findByRole("dialog", { name: "Tiện nghi" });
    await user.click(within(sheet).getByRole("checkbox", { name: "Bồn tắm" }));
    expect(push).not.toHaveBeenCalled();

    await user.click(within(sheet).getByRole("button", { name: "Áp dụng" }));
    expect(push).toHaveBeenCalledWith(`${base}&tien-nghi=ban-cong,bon-tam`, { scroll: false });
  });

  it("chọn loại phòng trong bảng rồi bấm Áp dụng", async () => {
    const user = userEvent.setup();
    render(<RoomFilterBar amenities={amenities} search={search} />);

    await user.click(screen.getByRole("button", { name: "Loại phòng" }));
    const sheet = await screen.findByRole("dialog", { name: "Loại phòng" });
    await user.click(within(sheet).getByRole("checkbox", { name: "Family Sky Villa" }));
    await user.click(within(sheet).getByRole("button", { name: "Áp dụng" }));

    expect(push).toHaveBeenCalledWith(`${base}&loai=family-sky-villa&tien-nghi=ban-cong`, {
      scroll: false,
    });
  });

  it("đóng bảng mà không bấm Áp dụng thì URL giữ nguyên", async () => {
    const user = userEvent.setup();
    render(<RoomFilterBar amenities={amenities} search={search} />);

    await user.click(screen.getByRole("button", { name: "Sắp xếp" }));
    const sheet = await screen.findByRole("dialog", { name: "Sắp xếp" });
    await user.click(within(sheet).getByRole("radio", { name: "Giá cao trước" }));
    await user.keyboard("{Escape}");

    expect(push).not.toHaveBeenCalled();
  });
});

describe("RoomSortSelect", () => {
  it("đổi cách sắp xếp trên URL", async () => {
    const user = userEvent.setup();
    render(<RoomSortSelect search={search} />);

    await user.click(screen.getByRole("combobox", { name: "Sắp xếp" }));
    await user.click(await screen.findByRole("option", { name: "Giá cao trước" }));

    expect(push).toHaveBeenCalledWith(`${base}&tien-nghi=ban-cong&xep=gia-giam`, {
      scroll: false,
    });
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
