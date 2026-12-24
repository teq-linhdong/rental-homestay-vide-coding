import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { site } from "@/config/site";
import {
  ContactBranches,
  ContactCta,
  ContactPhone,
} from "@/features/content/components/contact-info";
import { PendingNote } from "@/features/content/components/content-page";
import { getBranches } from "@/features/rooms/api/get-rooms";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Số điện thoại, địa chỉ và bản đồ từng cơ sở của Happy Home.",
};

// Đọc API ở server lúc có yêu cầu: build Docker không gọi được API.
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const branches = (await getBranches()).map((branch) => ({
    ...branch,
    roomsHref: `${paths.rooms}?${toRoomListQuery({ branch: branch.slug })}`,
  }));

  return (
    <PageContainer className="items-stretch gap-10 py-8 md:gap-14 md:py-14">
      <header className="flex flex-col gap-3 md:max-w-[720px]">
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Liên hệ</h1>
        <p className="text-lg text-muted-foreground">
          Gọi cho chủ nhà hoặc ghé một trong các cơ sở.
        </p>
        <PendingNote />
      </header>
      <ContactPhone phone={site.contact.phone} />
      <ContactBranches branches={branches} />
      <ContactCta />
    </PageContainer>
  );
}
