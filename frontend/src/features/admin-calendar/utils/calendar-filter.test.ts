import { describe, expect, it } from "vitest";

import type { AdminCalendarRoom } from "@/features/admin-calendar/api/get-admin-calendar";

import { filterRooms, toggleStatus } from "./calendar-filter";

const DAYS = ["2027-01-04", "2027-01-05"];

function room(slug: string, items: AdminCalendarRoom["items"]): AdminCalendarRoom {
  return { slug, name: slug, items };
}

/** Một đêm, nhận 14:00 ngày `day` (giờ Việt Nam), trả 12:00 ngày `next`. */
function night(day: string, next: string) {
  return { startAt: `${day}T07:00:00Z`, endAt: `${next}T05:00:00Z` };
}

const ROOMS = [
  // Kín cả hai ngày: một đơn đã xác nhận và một đơn chờ duyệt.
  room("kin", [
    { kind: "booking", status: "confirmed", ...night("2027-01-04", "2027-01-05") },
    { kind: "booking", status: "pending", ...night("2027-01-05", "2027-01-06") },
  ]),
  // Khóa một ngày, ngày còn lại trống.
  room("khoa", [{ kind: "block", ...night("2027-01-04", "2027-01-05") }]),
  // Chỉ có đơn của đêm trước tuần, trả sáng thứ Hai: không tính là có đơn trong tuần.
  room("trong", [{ kind: "booking", status: "confirmed", ...night("2027-01-03", "2027-01-04") }]),
];

const slugs = (rooms: AdminCalendarRoom[]) => rooms.map((item) => item.slug);

describe("filterRooms", () => {
  it("không chọn gì thì giữ mọi phòng", () => {
    expect(slugs(filterRooms(ROOMS, DAYS, []))).toEqual(["kin", "khoa", "trong"]);
  });

  it("lọc theo trạng thái của mục phủ các ngày đang xem", () => {
    expect(slugs(filterRooms(ROOMS, DAYS, ["da-xac-nhan"]))).toEqual(["kin"]);
    expect(slugs(filterRooms(ROOMS, DAYS, ["cho-duyet"]))).toEqual(["kin"]);
    expect(slugs(filterRooms(ROOMS, DAYS, ["da-khoa"]))).toEqual(["khoa"]);
  });

  it("Trống là phòng còn ít nhất một ngày không có mục nào", () => {
    expect(slugs(filterRooms(ROOMS, DAYS, ["trong"]))).toEqual(["khoa", "trong"]);
  });

  it("chọn nhiều trạng thái thì phòng khớp một trong số đó", () => {
    expect(slugs(filterRooms(ROOMS, DAYS, ["cho-duyet", "da-khoa"]))).toEqual(["kin", "khoa"]);
  });
});

describe("toggleStatus", () => {
  it("bật, tắt và giữ thứ tự của các nút", () => {
    expect(toggleStatus(["trong"], "cho-duyet")).toEqual(["cho-duyet", "trong"]);
    expect(toggleStatus(["cho-duyet", "trong"], "trong")).toEqual(["cho-duyet"]);
  });
});
