import type { Metadata } from "next";

import { site } from "@/config/site";
import { ContactInfo } from "@/features/content/components/contact-info";
import { ContentPage } from "@/features/content/components/content-page";
import { getBranches } from "@/features/rooms/api/get-rooms";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Số điện thoại, địa chỉ và bản đồ từng cơ sở của Happy Home.",
};

export default async function ContactPage() {
  const branches = await getBranches();

  return (
    <ContentPage title="Liên hệ" intro="Gọi cho chủ nhà hoặc ghé một trong các cơ sở." isDraft>
      <ContactInfo phone={site.contact.phone} branches={branches} />
    </ContentPage>
  );
}
