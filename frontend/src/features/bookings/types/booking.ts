// Kiểu gửi đơn và kết quả, sinh từ backend/openapi.yaml; không viết tay.
import type { components } from "@/types/api.gen";

type Schemas = components["schemas"];

export type BookingGuest = Schemas["BookingGuest"];
export type BookingStay =
  Schemas["BookingNightStay"] | Schemas["BookingHourStay"] | Schemas["BookingOvernightStay"];
export type BookingRequest = Schemas["BookingRequest"];
export type BookingCreated = Schemas["BookingCreated"];

/** Kết quả phía giao diện sau khi gửi đơn; ánh xạ từ mã trả về của API (201, 409, lỗi khác). */
export type BookingResult =
  { status: "created"; code: string } | { status: "room-unavailable" } | { status: "failed" };
