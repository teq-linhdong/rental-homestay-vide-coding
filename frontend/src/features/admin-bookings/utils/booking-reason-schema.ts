import { z } from "zod";

/** Lý do từ chối hoặc hủy: bắt buộc, tối đa 500 ký tự (khớp API `AdminBookingReason`). */
export const bookingReasonSchema = z.object({
  reason: z.string().trim().min(1, "Nhập lý do.").max(500, "Lý do tối đa 500 ký tự."),
});

export type BookingReasonValues = z.infer<typeof bookingReasonSchema>;
