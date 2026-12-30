import { describe, expect, it } from "vitest";

import {
  parseVnd,
  roomFormSchema,
  toRoomCreate,
  formatVnd,
  toRoomUpdate,
  type RoomFormValues,
} from "@/features/admin-rooms/utils/room-form";

const BASE: RoomFormValues = {
  branchSlug: "ho-tay",
  slug: "phong-moi",
  code: "P.401",
  roomType: "standard",
  name: "Phòng Mới",
  description: "",
  maxGuests: "3",
  includedGuests: "2",
  extraGuestFee: "100.000",
  nightPrice: "450.000",
  comboTwoHours: "390.000",
  comboThreeHours: "",
  comboFourHours: "510.000",
  comboSixHours: "",
  comboSevenHours: "760.000",
  comboOvernight: "810.000",
  comboExtraHour: "80.000",
  isActive: true,
};

describe("parseVnd", () => {
  it("đọc số có dấu chấm ngăn nghìn và số thuần", () => {
    expect(parseVnd("450.000")).toBe(450000);
    expect(parseVnd("450000")).toBe(450000);
  });

  it("trả null khi không phải số nguyên không âm", () => {
    expect(parseVnd("abc")).toBeNull();
    expect(parseVnd("-5")).toBeNull();
    expect(parseVnd("")).toBeNull();
  });
});

// Ô giá gói để trống là không bán gói đó; combo giờ cần giá thêm giờ.
describe("roomFormSchema giá combo", () => {
  const NO_COMBOS = {
    comboTwoHours: "",
    comboThreeHours: "",
    comboFourHours: "",
    comboSixHours: "",
    comboSevenHours: "",
    comboOvernight: "",
    comboExtraHour: "",
  };
  const errorFields = (values: object) =>
    roomFormSchema.safeParse(values).error?.issues.map((issue) => issue.path[0]) ?? [];

  it("chấp nhận khi đủ mọi mức giá", () => {
    expect(roomFormSchema.safeParse(BASE).success).toBe(true);
  });

  it("chấp nhận phòng chỉ có giá ngày, gửi mọi gói là null", () => {
    const values = { ...BASE, ...NO_COMBOS };

    expect(errorFields(values)).toEqual([]);
    expect(Object.values(toRoomUpdate(values).comboPrices).every((price) => price === null)).toBe(
      true,
    );
  });

  it.each(["comboTwoHours", "comboOvernight"] as const)(
    "bỏ trống %s được, bằng 0 thì báo lỗi",
    (field) => {
      expect(errorFields({ ...BASE, [field]: "" })).toEqual([]);
      expect(errorFields({ ...BASE, [field]: "0" })).toEqual([field]);
    },
  );

  it("bắt nhập giá thêm giờ khi có combo theo giờ", () => {
    expect(errorFields({ ...BASE, comboExtraHour: "" })).toEqual(["comboExtraHour"]);
  });

  it("không cho chỉ bán combo 7h", () => {
    const values = { ...BASE, ...NO_COMBOS, comboSevenHours: "760.000", comboExtraHour: "80.000" };

    expect(errorFields(values)).toEqual(["comboSevenHours"]);
  });
});

describe("roomFormSchema số khách", () => {
  it("báo lỗi khi số khách đã gồm lớn hơn sức chứa", () => {
    const result = roomFormSchema.safeParse({ ...BASE, includedGuests: "4" });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain("includedGuests");
  });
});

describe("toRoomUpdate và toRoomCreate", () => {
  it("đổi tiền từ chuỗi có dấu chấm sang số đồng", () => {
    const body = toRoomUpdate(BASE);

    expect(body).toMatchObject({
      nightPrice: 450000,
      extraGuestFeeVnd: 100000,
      comboPrices: {
        twoHours: 390000,
        threeHours: null,
        fourHours: 510000,
        sixHours: null,
        sevenHours: 760000,
        overnight: 810000,
        extraHour: 80000,
      },
      maxGuests: 3,
      includedGuests: 2,
    });
  });

  it("khi thêm mới có thêm đường dẫn và cơ sở", () => {
    expect(toRoomCreate(BASE)).toMatchObject({ slug: "phong-moi", branchSlug: "ho-tay" });
  });
});

describe("formatVnd", () => {
  it("định dạng số đồng có dấu chấm ngăn nghìn", () => {
    expect(formatVnd(450000)).toBe("450.000");
  });
});
