import { describe, expect, it } from "vitest";

import type { FaqItem } from "./faq-items";
import { groupFaqItems } from "./group-faq-items";

const item = (question: string, group: FaqItem["group"]): FaqItem => ({
  question,
  answer: "Trả lời",
  group,
});

describe("groupFaqItems", () => {
  it("xếp câu hỏi vào đúng nhóm và giữ thứ tự nhóm theo khai báo", () => {
    const sections = groupFaqItems([
      item("Gửi xe?", "trong-o"),
      item("Giữ chỗ bao lâu?", "dat-phong"),
      item("Nhận phòng lúc mấy giờ?", "nhan-tra"),
    ]);

    expect(sections.map((section) => section.id)).toEqual(["dat-phong", "nhan-tra", "trong-o"]);
    expect(sections[0]?.items.map((i) => i.question)).toEqual(["Giữ chỗ bao lâu?"]);
  });

  it("giữ thứ tự câu hỏi trong cùng một nhóm", () => {
    const sections = groupFaqItems([
      item("Câu 1", "dat-phong"),
      item("Câu 2", "dat-phong"),
      item("Câu 3", "dat-phong"),
    ]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.items.map((i) => i.question)).toEqual(["Câu 1", "Câu 2", "Câu 3"]);
  });

  it("bỏ nhóm không có câu hỏi nào để không hiện tiêu đề trống", () => {
    const sections = groupFaqItems([item("Gửi xe?", "trong-o")]);

    expect(sections.map((section) => section.id)).toEqual(["trong-o"]);
  });

  it("trả về danh sách rỗng khi không có câu hỏi", () => {
    expect(groupFaqItems([])).toEqual([]);
  });
});
