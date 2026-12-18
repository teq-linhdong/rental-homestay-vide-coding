// Kiểu tạm cho giai đoạn 2, đặt tên theo dự kiến của API.
// Thay bằng kiểu sinh từ backend/openapi.yaml ở việc 3.0.

export type BookingGuest = {
  name: string;
  phone: string;
  /** null khi khách không nhập. */
  email: string | null;
  notes: string | null;
};

export type BookingRequest = {
  roomSlug: string;
  /** YYYY-MM-DD */
  checkIn: string;
  /** YYYY-MM-DD, không tính đêm ở */
  checkOut: string;
  guests: number;
  guest: BookingGuest;
  /** Gửi lại cùng khóa thì không tạo thêm đơn. */
  idempotencyKey: string;
};

export type BookingResult =
  { status: "created"; code: string } | { status: "room-unavailable" } | { status: "failed" };
