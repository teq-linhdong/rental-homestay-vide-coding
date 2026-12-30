import { describe, expect, it } from "vitest";

import {
  describeStay,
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

describe("phân trang trên URL", () => {
  it("ghi và đọc trang từ 2 trở đi, trang đầu không ghi lên URL", () => {
    expect(toRoomListQuery({ page: 3 })).toBe("trang=3");
    expect(toRoomListQuery({ guests: 2, page: 1 })).toBe("khach=2");
    expect(parseRoomListSearch({ trang: "3" }).page).toBe(3);
  });

  it("bỏ qua số trang sai để link gõ tay vẫn mở được", () => {
    for (const trang of ["0", "1", "-2", "abc", "2.5"]) {
      expect(parseRoomListSearch({ trang }).page).toBeUndefined();
    }
  });
});

describe("parseRoomListSearch", () => {
  it("đọc đủ bộ lọc từ URL, và ghi lại ra đúng URL ban đầu", () => {
    const url =
      "co-so=ho-tay&nhan=2026-12-31&tra=2027-01-02&khach=3&gia=tren-800&loai=deluxe,premium&tien-nghi=ban-cong,bep&xep=rong-nhat";
    const search = parseRoomListSearch(Object.fromEntries(new URLSearchParams(url)));

    expect(search).toEqual({
      branch: "ho-tay",
      checkIn: "2026-12-31",
      checkOut: "2027-01-02",
      guests: 3,
      price: "tren-800",
      roomTypes: ["deluxe", "premium"],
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
      roomTypes: [],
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
        loai: "premium,vip,,deluxe,premium",
        "tien-nghi": "ban-cong,,BEP,ban-cong,<script>",
        xep: "ngau-nhien",
      }),
    ).toMatchObject({
      branch: undefined,
      guests: undefined,
      price: undefined,
      roomTypes: ["deluxe", "premium"],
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

describe("tìm theo giờ", () => {
  const hourInput = { kind: "hour", checkIn: "", checkOut: "", guests: "2" } as const;

  it("cho phép bỏ trống ngày để xem mọi phòng", () => {
    expect(validateRoomSearch({ ...hourInput, date: "" }, today)).toEqual({
      isValid: true,
      search: { kind: "hour", combo: "2h", hourly: undefined, guests: 2 },
    });
  });

  it("nhận ngày, giờ bắt đầu và số giờ hợp lệ, kể cả kết thúc đúng giờ đóng cửa", () => {
    const result = validateRoomSearch(
      { ...hourInput, date: "2026-12-20", startHour: "20", hours: "2" },
      today,
    );
    expect(result).toMatchObject({
      isValid: true,
      search: { kind: "hour", hourly: { date: "2026-12-20", startHour: 20, hours: 2 } },
    });
  });

  it.each([
    ["ngày đã qua", { date: "2026-12-17", startHour: "14", hours: "2" }, "date"],
    ["ngày không tồn tại", { date: "2027-02-30", startHour: "14", hours: "2" }, "date"],
    ["ít hơn số giờ tối thiểu", { date: "2026-12-20", startHour: "14", hours: "1" }, "slot"],
    ["kết thúc sau giờ đóng cửa", { date: "2026-12-20", startHour: "21", hours: "2" }, "slot"],
    ["bắt đầu trước giờ mở cửa", { date: "2026-12-20", startHour: "7", hours: "2" }, "slot"],
  ])("báo lỗi khi %s", (_, fields, key) => {
    const result = validateRoomSearch({ ...hourInput, ...fields }, today);
    expect(result.isValid).toBe(false);
    if (!result.isValid) expect(Object.keys(result.errors)).toEqual([key]);
  });

  it("ghi lên URL và đọc lại ra cùng khung giờ", () => {
    const query = toRoomListQuery({
      kind: "hour",
      combo: "2h",
      hourly: { date: "2026-12-20", startHour: 14, hours: 3 },
      guests: 2,
    });
    expect(query).toBe("kieu=gio&ngay=2026-12-20&tu=14&so-gio=3&combo=2h&khach=2");
    expect(parseRoomListSearch(Object.fromEntries(new URLSearchParams(query)))).toMatchObject({
      kind: "hour",
      hourly: { date: "2026-12-20", startHour: 14, hours: 3 },
      checkIn: undefined,
    });
  });

  it("theo giờ thì bỏ qua nhan và tra, theo đêm thì bỏ qua ngay, tu, so-gio", () => {
    const hour = parseRoomListSearch({ kieu: "gio", nhan: "2026-12-20", tra: "2026-12-22" });
    expect(hour).toMatchObject({ kind: "hour", checkIn: undefined, hourly: undefined });
    const night = parseRoomListSearch({ ngay: "2026-12-20", tu: "14", "so-gio": "2" });
    expect(night).toMatchObject({ kind: undefined, hourly: undefined });
  });

  it.each([
    { tu: "7", "so-gio": "2" },
    { tu: "21", "so-gio": "2" },
    { tu: "14", "so-gio": "1" },
    { tu: "abc", "so-gio": "2" },
    { tu: "14" },
  ])("bỏ khung giờ sai trên URL: %j", (fields) => {
    const search = parseRoomListSearch({ kieu: "gio", ngay: "2026-12-20", ...fields });
    expect(search.kind).toBe("hour");
    expect(search.hourly).toBeUndefined();
  });

  it("URL không ghi combo thì suy ra từ số giờ", () => {
    const combo = (tu: string, hours: string) =>
      parseRoomListSearch({ kieu: "gio", ngay: "2026-12-20", tu, "so-gio": hours }).combo;
    expect(combo("14", "3")).toBe("2h");
    expect(combo("14", "5")).toBe("4h");
    expect(combo("10", "7")).toBe("7h");
    // 15:00 thêm 7 giờ quá 21:00 nên không phải combo 7h.
    expect(combo("15", "7")).toBe("4h");
  });

  it("combo 7h chỉ nhận giờ trong khung 10:00–21:00", () => {
    const search = (startHour: string) =>
      validateRoomSearch(
        { ...hourInput, combo: "7h", date: "2026-12-20", startHour, hours: "7" },
        today,
      );
    expect(search("14").isValid).toBe(true);
    expect(search("15").isValid).toBe(false);
    expect(search("9").isValid).toBe(false);
  });

  it("combo đêm ghi kieu=qua-dem và bỏ bộ lọc giá", () => {
    const query = toRoomListQuery({
      kind: "overnight",
      overnightDate: "2026-12-20",
      price: "duoi-500",
      guests: 2,
    });
    expect(query).toBe("kieu=qua-dem&ngay=2026-12-20&khach=2");
    expect(
      parseRoomListSearch({ kieu: "qua-dem", ngay: "2026-12-20", gia: "duoi-500" }),
    ).toMatchObject({ kind: "overnight", overnightDate: "2026-12-20", price: undefined });
    expect(describeStay({ kind: "overnight", overnightDate: "2026-12-31" })).toBe(
      "21:00 31/12 – 09:00 01/01",
    );
  });

  it("mô tả thời gian đã chọn", () => {
    expect(describeStay({ checkIn: "2026-12-20", checkOut: "2026-12-22" })).toBe("20/12 – 22/12");
    expect(
      describeStay({ kind: "hour", hourly: { date: "2026-12-20", startHour: 14, hours: 3 } }),
    ).toBe("20/12 · 14:00 – 17:00");
    expect(describeStay({ kind: "hour" })).toBeUndefined();
  });
});
