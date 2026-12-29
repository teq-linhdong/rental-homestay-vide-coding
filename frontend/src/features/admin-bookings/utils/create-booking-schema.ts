import { z } from "zod";

/** Form tạo đơn cho khách gọi điện. Các ô là chuỗi như trên màn hình; đổi kiểu khi gửi. */
export const createBookingSchema = z
  .object({
    branch: z.string().min(1, "Chọn cơ sở."),
    roomSlug: z.string().min(1, "Chọn phòng."),
    kind: z.enum(["night", "hour", "overnight"]),
    checkIn: z.string(),
    checkOut: z.string(),
    date: z.string(),
    startHour: z.string(),
    hours: z.string(),
    guestName: z.string().trim().min(1, "Nhập tên khách.").max(100, "Tên tối đa 100 ký tự."),
    phone: z
      .string()
      .trim()
      .min(8, "Số điện thoại từ 8 đến 15 số.")
      .max(15, "Số điện thoại từ 8 đến 15 số."),
    guests: z.string().refine((value) => /^[1-6]$/.test(value), "Số khách từ 1 đến 6."),
    notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự."),
  })
  .superRefine((values, context) => {
    if (values.kind === "night") {
      if (!values.checkIn) {
        context.addIssue({ code: "custom", path: ["checkIn"], message: "Chọn ngày nhận phòng." });
      }
      if (!values.checkOut || (values.checkIn && values.checkOut <= values.checkIn)) {
        context.addIssue({
          code: "custom",
          path: ["checkOut"],
          message: "Ngày trả phải sau ngày nhận.",
        });
      }
      return;
    }

    if (!values.date) {
      context.addIssue({ code: "custom", path: ["date"], message: "Chọn ngày thuê." });
    }
    if (values.kind === "overnight") return;
    if (!/^\d+$/.test(values.hours) || Number(values.hours) < 1) {
      context.addIssue({ code: "custom", path: ["hours"], message: "Số giờ từ 1 trở lên." });
    }
  });

export type CreateBookingValues = z.infer<typeof createBookingSchema>;
