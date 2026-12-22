import { z } from "zod";

/** Số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng 0. Cho phép nhập có dấu cách, chấm, gạch. */
const PHONE_PATTERN = /^0\d{9}$/;

export const bookingFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nhập họ và tên (ít nhất 2 ký tự)")
    .max(100, "Họ và tên tối đa 100 ký tự"),
  phone: z
    .string()
    .transform((value) => value.replace(/[\s.-]/g, ""))
    .pipe(z.string().regex(PHONE_PATTERN, "Số điện thoại cần đủ 10 chữ số, bắt đầu bằng 0")),
  email: z
    .string()
    .trim()
    .pipe(
      z.email({
        error: (issue) =>
          issue.input === "" ? "Nhập email để nhận xác nhận đơn" : "Email chưa đúng định dạng",
      }),
    ),
  notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự"),
  hasAcceptedPolicy: z
    .boolean()
    .refine((value) => value, "Cần đồng ý nội quy và chính sách hủy phòng để tiếp tục"),
});

/** Giá trị đang nhập trong form (ô trống là ""). */
export type BookingFormInput = z.input<typeof bookingFormSchema>;
/** Giá trị đã kiểm tra. */
export type BookingFormValues = z.output<typeof bookingFormSchema>;

export const bookingFormDefaults: BookingFormInput = {
  name: "",
  phone: "",
  email: "",
  notes: "",
  hasAcceptedPolicy: false,
};

/** Mã đơn dạng HH-XXXXXX. */
export const BOOKING_CODE_PATTERN = /^HH-[A-Z0-9]{6}$/;
