import type { Metadata } from "next";

import { ContentPage } from "@/features/content/components/content-page";
import { FaqList } from "@/features/content/components/faq-list";
import { faqItems } from "@/features/content/utils/faq-items";

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp",
  description:
    "Giờ nhận trả phòng, hủy phòng, gửi xe và các câu hỏi khác khi thuê phòng Happy Home.",
};

export default function FaqPage() {
  return (
    <ContentPage title="Câu hỏi thường gặp" isDraft>
      <FaqList items={faqItems} />
    </ContentPage>
  );
}
