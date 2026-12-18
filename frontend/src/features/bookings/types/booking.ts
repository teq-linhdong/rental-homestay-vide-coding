// Kiểu tạm cho giai đoạn 2, đặt tên theo dự kiến của API.
// Thay bằng kiểu sinh từ backend/openapi.yaml ở việc 3.0.

export type BookingGuest = {
  name: string;
  phone: string;
  /** null khi khách không nhập. */
  email: string | null;
  notes: string | null;
};

/** Thời gian thuê: theo đêm hoặc theo giờ trong một ngày. */
export type BookingStay =
  | {
      kind: "night";
      /** YYYY-MM-DD */
      checkIn: string;
      /** YYYY-MM-DD, không tính đêm ở */
      checkOut: string;
    }
  | {
      kind: "hour";
      /** YYYY-MM-DD */
      date: string;
      /** Giờ bắt đầu, 0–23. */
      startHour: number;
      /** Số giờ; đơn kết thúc lúc startHour + hours. */
      hours: number;
    };

export type BookingRequest = {
  roomSlug: string;
  stay: BookingStay;
  guests: number;
  guest: BookingGuest;
  /** Gửi lại cùng khóa thì không tạo thêm đơn. */
  idempotencyKey: string;
};

export type BookingResult =
  { status: "created"; code: string } | { status: "room-unavailable" } | { status: "failed" };
