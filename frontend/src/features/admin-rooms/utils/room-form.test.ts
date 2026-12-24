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
  name: "Phòng Mới",
  description: "",
  maxGuests: "3",
  includedGuests: "2",
  extraGuestFee: "100.000",
  nightPrice: "450.000",
  hourFirstPrice: "160.000",
  hourNextPrice: "60.000",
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

// Test này kiểm tra quy tắc cặp giá giờ phía giao diện: một mức không được lưu một mình.
describe("roomFormSchema giá giờ", () => {
  it("chấp nhận khi có cả hai mức giá giờ", () => {
    expect(roomFormSchema.safeParse(BASE).success).toBe(true);
  });

  it("chấp nhận khi bỏ trống cả hai mức, phòng không thuê theo giờ", () => {
    const result = roomFormSchema.safeParse({ ...BASE, hourFirstPrice: "", hourNextPrice: "" });

    expect(result.success).toBe(true);
  });

  it("báo lỗi khi chỉ nhập giá giờ đầu", () => {
    const result = roomFormSchema.safeParse({ ...BASE, hourNextPrice: "" });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain("hourNextPrice");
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
  it("đổi giá giờ trống thành null để phòng không thuê theo giờ", () => {
    const body = toRoomUpdate({ ...BASE, hourFirstPrice: "", hourNextPrice: "" });

    expect(body.hourFirstPrice).toBeNull();
    expect(body.hourNextPrice).toBeNull();
  });

  it("đổi tiền từ chuỗi có dấu chấm sang số đồng", () => {
    const body = toRoomUpdate(BASE);

    expect(body).toMatchObject({
      nightPrice: 450000,
      extraGuestFeeVnd: 100000,
      hourFirstPrice: 160000,
      hourNextPrice: 60000,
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
