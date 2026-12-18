import type { Metadata } from "next";

import { ContentPage, ContentSection } from "@/features/content/components/content-page";

export const metadata: Metadata = {
  title: "Chính sách hủy phòng",
  description: "Quy định hủy và đổi ngày khi thuê phòng Happy Home.",
};

export default function CancellationPolicyPage() {
  return (
    <ContentPage title="Chính sách hủy phòng" isDraft>
      <ContentSection title="Hủy phòng">
        <p>[Hủy trước bao lâu thì được miễn phí, sau đó tính thế nào]</p>
      </ContentSection>
      <ContentSection title="Đổi ngày">
        <p>[Cách đổi ngày và điều kiện]</p>
      </ContentSection>
      <ContentSection title="Đơn chờ xác nhận">
        <p>[Thời gian giữ chỗ cho yêu cầu đang chờ chủ nhà xác nhận]</p>
      </ContentSection>
    </ContentPage>
  );
}
