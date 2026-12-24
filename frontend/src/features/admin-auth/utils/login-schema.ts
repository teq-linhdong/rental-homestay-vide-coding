import { z } from "zod";

/** Mật khẩu tối đa 256 ký tự, khớp với giới hạn của API. */
export const loginSchema = z.object({
  email: z.email({ message: "Nhập đúng địa chỉ email" }).max(254, { message: "Email quá dài" }),
  password: z
    .string()
    .min(1, { message: "Nhập mật khẩu" })
    .max(256, { message: "Mật khẩu quá dài" }),
});

export type LoginValues = z.infer<typeof loginSchema>;
