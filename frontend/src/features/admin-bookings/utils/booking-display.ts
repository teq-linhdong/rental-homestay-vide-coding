import type { BookingAction } from "@/features/admin-bookings/api/change-admin-booking";
import type { AdminBookingStatus } from "@/features/admin-bookings/api/list-admin-bookings";
import { dayjs, VIETNAM_TIME_ZONE } from "@/lib/dayjs";
import type { components } from "@/types/api.gen";
import { nextDay, OVERNIGHT_END, OVERNIGHT_START } from "@/utils/combo";
import { countNights } from "@/utils/date";
import { formatDate, formatHour, formatHourRange } from "@/utils/format";

export const STATUS_LABELS: Record<AdminBookingStatus, string> = {
  pending: "Chờ duyệt",
  confirmed: "Đã xác nhận",
  rejected: "Đã từ chối",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
  completed: "Hoàn thành",
};

export type BookingStay =
  | components["schemas"]["BookingNightStay"]
  | components["schemas"]["BookingHourStay"]
  | components["schemas"]["BookingOvernightStay"];

/**
 * "2026-01-26" và "2026-01-28" → "26/01/2026 → 28/01/2026 (2 đêm)"; giờ thuê → "27/01/2026, 14:00 – 17:00";
 * combo đêm → "27/01/2026 21:00 → 28/01/2026 09:00 (combo đêm)".
 */
export function formatStay(stay: BookingStay): string {
  if (stay.kind === "night") {
    const nights = countNights(stay.checkIn, stay.checkOut);
    const suffix = nights === null ? "" : ` (${nights} đêm)`;
    return `${formatDate(stay.checkIn)} → ${formatDate(stay.checkOut)}${suffix}`;
  }
  if (stay.kind === "overnight") {
    const from = `${formatDate(stay.date)} ${formatHour(OVERNIGHT_START)}`;
    const to = `${formatDate(nextDay(stay.date))} ${formatHour(OVERNIGHT_END)}`;
    return `${from} → ${to} (combo đêm)`;
  }
  return `${formatDate(stay.date)}, ${formatHourRange(stay.startHour, stay.hours)}`;
}

/** Mốc hệ thống (UTC) hiển thị theo giờ Việt Nam: "26/01/2026 09:12". */
export function formatDateTime(iso: string): string {
  return dayjs(iso).tz(VIETNAM_TIME_ZONE).format("DD/MM/YYYY HH:mm");
}

/**
 * Nút thao tác hiện theo trạng thái, theo luật của API.
 * Chỉ quyết định nút nào hiện. Nếu đơn đã đổi trạng thái, API vẫn trả 409 và giao diện báo lại.
 */
export function availableActions(status: AdminBookingStatus): BookingAction[] {
  switch (status) {
    case "pending":
      return ["confirm", "reject", "cancel"];
    case "confirmed":
      return ["complete", "cancel"];
    case "rejected":
    case "cancelled":
    case "expired":
    case "completed":
      return [];
  }
}

/** Đơn tạo qua điện thoại có thể không có email khách (docs/design.md mục 12). */
export function customerEmailLabel(email: string): string {
  return email === "" ? "Không có email" : email;
}
