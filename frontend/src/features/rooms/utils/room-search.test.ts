import { describe, expect, it } from "vitest";

import {
  findBranch,
  parseRoomListSearch,
  toRoomListQuery,
  validateRoomSearch,
  withKnownBranch,
} from "./room-search";

const today = "2026-12-18";

describe("validateRoomSearch", () => {
  it("cho phép bỏ trống cả hai ngày để xem mọi phòng", () => {
    expect(validateRoomSearch({ checkIn: "", checkOut: "", guests: "2" }, today)).toEqual({
      isValid: true,
      search: { checkIn: undefined, checkOut: undefined, guests: 2 },
    });
  });

  it("giữ slug cơ sở; rỗng hay sai dạng thì là mọi cơ sở", () => {
    const branchOf = (branch: string) => {
      const result = validateRoomSearch({ branch, checkIn: "", checkOut: "", guests: "2" }, today);
      return result.isValid ? result.search.branch : "lỗi";
    };
    expect(branchOf("ho-tay")).toBe("ho-tay");
    expect(branchOf("")).toBeUndefined();
    expect(branchOf("Hồ Tây")).toBeUndefined();
  });

  it("nhận khoảng ngày qua năm", () => {
    const result = validateRoomSearch(
      { checkIn: "2026-12-31", checkOut: "2027-01-02", guests: "3" },
      today,
    );
    expect(result).toEqual({
      isValid: true,
      search: { checkIn: "2026-12-31", checkOut: "2027-01-02", guests: 3 },
    });
  });

  it("cho nhận phòng ngay hôm nay", () => {
    const result = validateRoomSearch(
      { checkIn: today, checkOut: "2026-12-19", guests: "2" },
      today,
    );
    expect(result.isValid).toBe(true);
  });

  it("báo lỗi khi chỉ chọn một ngày", () => {
    expect(validateRoomSearch({ checkIn: "2026-12-20", checkOut: "", guests: "2" }, today)).toEqual(
      { isValid: false, errors: { checkOut: "Chọn ngày trả phòng" } },
    );
    expect(validateRoomSearch({ checkIn: "", checkOut: "2026-12-20", guests: "2" }, today)).toEqual(
      { isValid: false, errors: { checkIn: "Chọn ngày nhận phòng" } },
    );
  });

  it("báo lỗi khi ngày trả không sau ngày nhận", () => {
    const sameDay = validateRoomSearch(
      { checkIn: "2026-12-20", checkOut: "2026-12-20", guests: "2" },
      today,
    );
    expect(sameDay).toEqual({
      isValid: false,
      errors: { checkOut: "Ngày trả phòng phải sau ngày nhận phòng" },
    });
  });

  it("báo lỗi khi ngày nhận đã qua", () => {
    const result = validateRoomSearch(
      { checkIn: "2026-12-17", checkOut: "2026-12-19", guests: "2" },
      today,
    );
    expect(result).toEqual({ isValid: false, errors: { checkIn: "Ngày nhận phòng đã qua" } });
  });

  it("báo lỗi khi ngày không tồn tại", () => {
    const result = validateRoomSearch(
      { checkIn: "2027-02-30", checkOut: "2027-03-02", guests: "2" },
      today,
    );
    expect(result).toEqual({ isValid: false, errors: { checkIn: "Ngày nhận phòng không hợp lệ" } });
  });

  it("bỏ qua số khách ngoài khoảng cho phép", () => {
    const result = validateRoomSearch({ checkIn: "", checkOut: "", guests: "99" }, today);
    expect(result).toEqual({
      isValid: true,
      search: { checkIn: undefined, checkOut: undefined, guests: undefined },
    });
  });
});

describe("toRoomListQuery", () => {
  it("dùng tên tham số tiếng Việt trên URL", () => {
    expect(
      toRoomListQuery({
        checkIn: "2026-12-20",
        checkOut: "2026-12-22",
        guests: 2,
        price: "500-800",
        amenities: ["ban-cong", "bon-tam"],
        sort: "gia-giam",
      }),
    ).toBe(
      "nhan=2026-12-20&tra=2026-12-22&khach=2&gia=500-800&tien-nghi=ban-cong,bon-tam&xep=gia-giam",
    );
  });

  it("bỏ tham số không có giá trị hay đang là mặc định", () => {
    expect(toRoomListQuery({ guests: 2, amenities: [], sort: "gia-tang" })).toBe("khach=2");
    expect(toRoomListQuery({})).toBe("");
  });
});

describe("parseRoomListSearch", () => {
  it("đọc đủ bộ lọc từ URL, và ghi lại ra đúng URL ban đầu", () => {
    const url =
      "co-so=ho-tay&nhan=2026-12-31&tra=2027-01-02&khach=3&gia=tren-800&tien-nghi=ban-cong,bep&xep=rong-nhat";
    const search = parseRoomListSearch(Object.fromEntries(new URLSearchParams(url)));

    expect(search).toEqual({
      branch: "ho-tay",
      checkIn: "2026-12-31",
      checkOut: "2027-01-02",
      guests: 3,
      price: "tren-800",
      amenities: ["ban-cong", "bep"],
      sort: "rong-nhat",
    });
    expect(toRoomListQuery(search)).toBe(url);
  });

  it("URL trống thì không lọc và sắp xếp mặc định", () => {
    expect(parseRoomListSearch({})).toEqual({
      branch: undefined,
      checkIn: undefined,
      checkOut: undefined,
      guests: undefined,
      price: undefined,
      amenities: [],
      sort: "gia-tang",
    });
  });

  it("bỏ qua giá trị sai thay vì báo lỗi", () => {
    expect(
      parseRoomListSearch({
        "co-so": "Hồ Tây",
        khach: "99",
        gia: "re-nhat",
        "tien-nghi": "ban-cong,,BEP,ban-cong,<script>",
        xep: "ngau-nhien",
      }),
    ).toMatchObject({
      branch: undefined,
      guests: undefined,
      price: undefined,
      amenities: ["ban-cong"],
      sort: "gia-tang",
    });
  });

  it("bỏ cả hai ngày khi thiếu một ngày, ngày không tồn tại hoặc ngày trả không sau ngày nhận", () => {
    const dates = (nhan: string, tra?: string) => {
      const search = parseRoomListSearch(tra === undefined ? { nhan } : { nhan, tra });
      return [search.checkIn, search.checkOut];
    };
    expect(dates("2026-12-20")).toEqual([undefined, undefined]);
    expect(dates("2027-02-30", "2027-03-02")).toEqual([undefined, undefined]);
    expect(dates("2026-12-20", "2026-12-20")).toEqual([undefined, undefined]);
    expect(dates("2026-12-20", "2026-12-21")).toEqual(["2026-12-20", "2026-12-21"]);
  });

  it("lấy giá trị đầu khi một tham số lặp lại", () => {
    expect(parseRoomListSearch({ khach: ["4", "2"] }).guests).toBe(4);
  });
});

describe("findBranch", () => {
  const branches = [{ slug: "ho-tay" }, { slug: "cau-giay" }];

  it("tìm cơ sở theo slug; không có hoặc slug lạ thì là mọi cơ sở", () => {
    expect(findBranch(branches, "cau-giay")).toEqual({ slug: "cau-giay" });
    expect(findBranch(branches, "da-dong-cua")).toBeUndefined();
    expect(findBranch(branches, undefined)).toBeUndefined();
  });
});

describe("withKnownBranch", () => {
  const branches = [{ slug: "ho-tay" }];
  const search = parseRoomListSearch({ "co-so": "ho-tay", khach: "2" });

  it("giữ cơ sở có thật, bỏ cơ sở không còn và giữ nguyên bộ lọc khác", () => {
    expect(withKnownBranch(search, branches)).toEqual(search);
    expect(withKnownBranch({ ...search, branch: "da-dong-cua" }, branches)).toEqual({
      ...search,
      branch: undefined,
    });
  });
});
