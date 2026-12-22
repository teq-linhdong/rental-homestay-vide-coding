import { faqGroups, type FaqGroupId, type FaqItem } from "@/features/content/utils/faq-items";

export type FaqGroupSection = { id: FaqGroupId; title: string; items: FaqItem[] };

/**
 * Chia câu hỏi theo nhóm, giữ thứ tự nhóm trong `faqGroups` và thứ tự câu hỏi trong nhóm.
 * Nhóm không có câu hỏi nào thì bỏ qua để không hiện tiêu đề trống.
 */
export function groupFaqItems(items: FaqItem[]): FaqGroupSection[] {
  return faqGroups
    .map((group) => ({
      id: group.id,
      title: group.title,
      items: items.filter((item) => item.group === group.id),
    }))
    .filter((section) => section.items.length > 0);
}
