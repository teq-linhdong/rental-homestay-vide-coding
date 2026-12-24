import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { ContentPage } from "@/features/content/components/content-page";
import { FaqGroups } from "@/features/content/components/faq-groups";
import { faqItems } from "@/features/content/utils/faq-items";
import { groupFaqItems } from "@/features/content/utils/group-faq-items";

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp",
  description:
    "Giờ nhận trả phòng, hủy phòng, gửi xe và các câu hỏi khác khi thuê phòng Happy Home.",
};

export default function FaqPage() {
  return (
    <ContentPage title="Câu hỏi thường gặp" isDraft wide>
      <FaqGroups sections={groupFaqItems(faqItems)} />
      <section
        aria-labelledby="faq-chua-thay"
        className="flex w-full flex-col gap-4 rounded-2xl bg-primary-deep p-6 text-primary-deep-foreground md:flex-row md:items-center md:justify-between md:p-10"
      >
        <div className="flex flex-col gap-2">
          <h2 id="faq-chua-thay" className="text-xl font-bold tracking-tight md:text-2xl">
            Chưa thấy câu trả lời?
          </h2>
          <p className="text-primary-deep-foreground/85">
            Gọi chủ nhà hoặc ghé một trong ba cơ sở.
          </p>
        </div>
        <Button asChild variant="accent" size="lg" className="self-start md:self-auto">
          <Link href={paths.contact}>Xem liên hệ</Link>
        </Button>
      </section>
    </ContentPage>
  );
}
