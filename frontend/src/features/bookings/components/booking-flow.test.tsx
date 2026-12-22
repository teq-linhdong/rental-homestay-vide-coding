import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BookingFlow } from "@/features/bookings/components/booking-flow";
import type { BookingResult, BookingStay } from "@/features/bookings/types/booking";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// Server action không chạy qua mạng giả được, nên giả lập hàm gọi nó.
const createBooking = vi.fn<() => Promise<BookingResult>>();
vi.mock("@/features/bookings/api/create-booking", () => ({
  createBooking: () => createBooking(),
}));

const nightStay: BookingStay = { kind: "night", checkIn: "2099-12-20", checkOut: "2099-12-22" };
const hourStay: BookingStay = { kind: "hour", date: "2099-12-20", startHour: 14, hours: 3 };

async function renderAtReview(stay: BookingStay = nightStay) {
  const user = userEvent.setup();
  render(
    <BookingFlow
      roomSlug="phong-ban-cong"
      roomName="Phòng Ban Công"
      roomCode="P.201"
      branchName="Hồ Tây"
      stay={stay}
      guests={2}
      priceLabel="450.000đ × 2 đêm"
      total={900_000}
      changeDatesHref="/phong/phong-ban-cong"
      otherRoomsHref="/phong"
    />,
  );
  await user.type(screen.getByLabelText("Họ và tên"), "Nguyễn Văn A");
  await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
  await user.type(screen.getByLabelText("Email"), "khach@example.com");
  await user.click(screen.getByRole("checkbox", { name: /Tôi đã đọc nội quy/ }));
  await user.click(screen.getByRole("button", { name: "Tiếp tục: xem lại" }));
  return user;
}

describe("BookingFlow", () => {
  it("bấm gửi hai lần liên tiếp chỉ gửi một đơn và khóa nút", async () => {
    createBooking.mockReturnValue(new Promise(() => undefined));
    const user = await renderAtReview();

    const send = await screen.findByRole("button", { name: "Gửi yêu cầu" });
    await user.dblClick(send);

    expect(createBooking).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Đang gửi…" })).toBeDisabled();
  });

  it("chuyển sang trang đã gửi khi tạo đơn thành công", async () => {
    createBooking.mockResolvedValue({ status: "created", code: "HH-7K2M9Q" });
    const user = await renderAtReview();

    await user.click(await screen.findByRole("button", { name: "Gửi yêu cầu" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/dat-phong/da-gui/HH-7K2M9Q"));
  });

  it("báo phòng vừa có người đặt, mở lại nút gửi và giữ thông tin", async () => {
    createBooking.mockResolvedValue({ status: "room-unavailable" });
    const user = await renderAtReview();

    await user.click(await screen.findByRole("button", { name: "Gửi yêu cầu" }));

    expect(await screen.findByText("Phòng vừa có người đặt")).toBeVisible();
    expect(screen.getByRole("button", { name: "Gửi yêu cầu" })).toBeEnabled();
    expect(screen.getByText("Nguyễn Văn A")).toBeVisible();
  });

  it("theo giờ: tóm tắt hiện giờ nhận, giờ trả và báo khung giờ không còn trống", async () => {
    createBooking.mockResolvedValue({ status: "room-unavailable" });
    const user = await renderAtReview(hourStay);

    expect(screen.getByText("14:00")).toBeVisible();
    expect(screen.getByText("17:00")).toBeVisible();

    await user.click(await screen.findByRole("button", { name: "Gửi yêu cầu" }));

    expect(await screen.findByText(/Khung giờ bạn chọn không còn trống/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Chọn giờ khác" })).toBeVisible();
  });
});
