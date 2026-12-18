import type { Metadata } from "next";

import { ContentPage, ContentSection } from "@/features/content/components/content-page";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: "Happy Home thu thập và dùng thông tin của khách như thế nào.",
};

export default function PrivacyPolicyPage() {
  return (
    <ContentPage title="Chính sách bảo mật" isDraft>
      <ContentSection title="Thông tin chúng tôi thu thập">
        <p>Họ tên, số điện thoại, email (nếu bạn nhập) và ghi chú khi bạn gửi yêu cầu đặt phòng.</p>
      </ContentSection>
      <ContentSection title="Mục đích sử dụng">
        <p>Chỉ để liên hệ xác nhận và phục vụ đơn đặt phòng của bạn. [Xác nhận lại với chủ nhà]</p>
      </ContentSection>
      <ContentSection title="Lưu trữ và chia sẻ">
        <p>[Lưu bao lâu, có chia sẻ cho bên thứ ba không]</p>
      </ContentSection>
      <ContentSection title="Quyền của bạn">
        <p>[Cách yêu cầu xem, sửa hoặc xóa thông tin]</p>
      </ContentSection>
    </ContentPage>
  );
}
