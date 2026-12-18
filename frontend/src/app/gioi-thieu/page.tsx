import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { ContentPage, ContentSection } from "@/features/content/components/content-page";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Happy Home: phòng riêng sạch sẽ, đủ tiện nghi cho chuyến đi ngắn ngày.",
};

export default function AboutPage() {
  return (
    <ContentPage
      title="Giới thiệu"
      intro="Happy Home cho thuê phòng riêng sạch sẽ, đủ tiện nghi cho chuyến đi ngắn ngày."
      isDraft
    >
      <ContentSection title="Về chúng tôi">
        <p>[Câu chuyện của Happy Home: ai làm, bắt đầu từ khi nào, vì sao]</p>
      </ContentSection>
      <ContentSection title="Điều chúng tôi chú trọng">
        <ul className="list-disc pl-5">
          <li>[Sạch sẽ: cách giữ phòng sạch]</li>
          <li>[Đủ tiện nghi: có gì trong mỗi phòng]</li>
          <li>[Hỗ trợ: giờ chủ nhà trả lời]</li>
        </ul>
      </ContentSection>
      <div>
        <Link href={paths.rooms} className={buttonVariants({ size: "lg" })}>
          Xem phòng
        </Link>
      </div>
    </ContentPage>
  );
}
