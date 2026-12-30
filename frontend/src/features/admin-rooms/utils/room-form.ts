import { z } from "zod";

import type {
  AdminBranchCreate,
  AdminBranchUpdate,
  AdminRoomCreate,
  AdminRoomUpdate,
} from "@/features/admin-rooms/api/rooms";
import { ROOM_TYPES } from "@/utils/room-type";

const MAX_GUESTS = 20;

/**
 * Đọc số tiền VND người quản trị gõ, ví dụ "450.000" hay "450000".
 * Trả null khi không phải số nguyên không âm.
 */
export function parseVnd(text: string): number | null {
  const digits = text.replace(/[\s.,]/g, "");
  if (!/^\d+$/.test(digits)) return null;

  const value = Number(digits);

  return Number.isSafeInteger(value) ? value : null;
}

const priceField = (message: string) =>
  z.string().refine((v) => {
    const value = parseVnd(v);

    return value !== null && value >= 1;
  }, message);

/** Ô giá gói: để trống là không bán, đã nhập thì phải lớn hơn 0. */
const optionalPriceField = () =>
  z.string().refine((v) => {
    if (v.trim() === "") return true;
    const value = parseVnd(v);

    return value !== null && value >= 1;
  }, "Nhập giá bằng số, lớn hơn 0, hoặc để trống.");

/** Form phòng. Các ô là chuỗi như trên màn hình; đổi kiểu khi gửi. */
export const roomFormSchema = z
  .object({
    branchSlug: z.string().min(1, "Chọn cơ sở."),
    slug: z
      .string()
      .trim()
      .min(1, "Nhập đường dẫn của phòng.")
      .max(80, "Đường dẫn tối đa 80 ký tự.")
      .regex(/^[a-z0-9-]+$/, "Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang."),
    code: z
      .string()
      .trim()
      .min(1, "Nhập mã phòng.")
      .max(12, "Mã phòng tối đa 12 ký tự.")
      .regex(/^[A-Za-z0-9.-]+$/, "Mã phòng chỉ gồm chữ, số, dấu chấm và dấu gạch ngang."),
    roomType: z.enum(ROOM_TYPES),
    name: z.string().trim().min(1, "Nhập tên phòng.").max(120, "Tên tối đa 120 ký tự."),
    description: z.string().trim().max(2000, "Mô tả tối đa 2000 ký tự."),
    maxGuests: z.string().refine((v) => isGuestCount(v), `Sức chứa từ 1 đến ${MAX_GUESTS} khách.`),
    includedGuests: z.string(),
    extraGuestFee: z
      .string()
      .refine((v) => parseVnd(v) !== null, "Nhập phụ thu bằng số, không âm."),
    nightPrice: priceField("Nhập giá ngày bằng số, lớn hơn 0."),
    comboTwoHours: optionalPriceField(),
    comboThreeHours: optionalPriceField(),
    comboFourHours: optionalPriceField(),
    comboSixHours: optionalPriceField(),
    comboSevenHours: optionalPriceField(),
    comboOvernight: optionalPriceField(),
    comboExtraHour: optionalPriceField(),
    isActive: z.boolean(),
  })
  .superRefine((values, context) => {
    const shorter = [
      values.comboTwoHours,
      values.comboThreeHours,
      values.comboFourHours,
      values.comboSixHours,
    ].some((value) => value.trim() !== "");
    if (values.comboSevenHours.trim() !== "" && !shorter) {
      context.addIssue({
        code: "custom",
        path: ["comboSevenHours"],
        message: "Combo 7h chỉ dùng ban ngày, cần thêm một combo giờ ngắn hơn.",
      });
    }
    if (shorter && values.comboExtraHour.trim() === "") {
      context.addIssue({
        code: "custom",
        path: ["comboExtraHour"],
        message: "Có combo theo giờ thì phải nhập giá thêm giờ.",
      });
    }
    if (isGuestCount(values.maxGuests)) {
      const included = Number(values.includedGuests);
      if (!isGuestCount(values.includedGuests) || included > Number(values.maxGuests)) {
        context.addIssue({
          code: "custom",
          path: ["includedGuests"],
          message: "Số khách đã gồm phải từ 1 đến sức chứa.",
        });
      }
    }
  });

export type RoomFormValues = z.infer<typeof roomFormSchema>;

/** Form cơ sở. Đường dẫn chỉ nhập khi thêm mới. */
export const branchFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Nhập đường dẫn của cơ sở.")
    .max(80, "Đường dẫn tối đa 80 ký tự.")
    .regex(/^[a-z0-9-]+$/, "Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang."),
  name: z.string().trim().min(1, "Nhập tên cơ sở.").max(120, "Tên tối đa 120 ký tự."),
  district: z.string().trim().min(1, "Nhập quận hoặc huyện.").max(80, "Tối đa 80 ký tự."),
  address: z.string().trim().min(1, "Nhập địa chỉ.").max(300, "Địa chỉ tối đa 300 ký tự."),
  mapUrl: z.string().trim().max(500, "Link bản đồ tối đa 500 ký tự."),
  isActive: z.boolean(),
});

export type BranchFormValues = z.infer<typeof branchFormSchema>;

function isGuestCount(text: string): boolean {
  if (!/^\d+$/.test(text)) return false;
  const value = Number(text);

  return value >= 1 && value <= MAX_GUESTS;
}

/** Đổi form đã kiểm tra sang nội dung thêm phòng. */
export function toRoomCreate(values: RoomFormValues): AdminRoomCreate {
  return { ...toRoomUpdate(values), slug: values.slug, branchSlug: values.branchSlug };
}

/** Đổi form đã kiểm tra sang nội dung sửa phòng. */
export function toRoomUpdate(values: RoomFormValues): AdminRoomUpdate {
  return {
    code: values.code,
    roomType: values.roomType,
    name: values.name,
    description: values.description,
    maxGuests: Number(values.maxGuests),
    includedGuests: Number(values.includedGuests),
    extraGuestFeeVnd: parseVnd(values.extraGuestFee) ?? 0,
    isActive: values.isActive,
    nightPrice: parseVnd(values.nightPrice) ?? 0,
    comboPrices: {
      // Ô trống là không bán gói đó.
      twoHours: parseVnd(values.comboTwoHours),
      threeHours: parseVnd(values.comboThreeHours),
      fourHours: parseVnd(values.comboFourHours),
      sixHours: parseVnd(values.comboSixHours),
      sevenHours: parseVnd(values.comboSevenHours),
      overnight: parseVnd(values.comboOvernight),
      extraHour: parseVnd(values.comboExtraHour),
    },
  };
}

/** Đổi form cơ sở đã kiểm tra sang nội dung sửa; mã trống của bản đồ là null. */
export function toBranchUpdate(values: BranchFormValues): AdminBranchUpdate {
  return {
    name: values.name,
    district: values.district,
    address: values.address,
    mapUrl: values.mapUrl === "" ? null : values.mapUrl,
    isActive: values.isActive,
  };
}

export function toBranchCreate(values: BranchFormValues): AdminBranchCreate {
  return { ...toBranchUpdate(values), slug: values.slug };
}

/** Định dạng số đồng cho màn hình, ví dụ 450000 thành "450.000". */
export function formatVnd(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value);
}
