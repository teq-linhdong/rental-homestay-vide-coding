"use server";

import type { BookingRequest, BookingResult } from "@/features/bookings/types/booking";

// MOCK: thay bằng API ở việc 3.5. Chưa lưu gì; phòng trong danh sách này luôn báo "vừa có người
// đặt" để dựng giao diện lỗi. Không ghi log thông tin khách.
const mockUnavailableRoomSlugs = new Set(["e2e-phong-20"]);
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

function randomCode(): string {
  const chars = Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)],
  );
  return `HH-${chars.join("")}`;
}

/** Gửi yêu cầu đặt phòng. Việc 3.5 đổi sang gọi API, giữ nguyên chữ ký. */
export async function createBooking(request: BookingRequest): Promise<BookingResult> {
  if (mockUnavailableRoomSlugs.has(request.roomSlug)) {
    return Promise.resolve({ status: "room-unavailable" });
  }
  return Promise.resolve({ status: "created", code: randomCode() });
}
