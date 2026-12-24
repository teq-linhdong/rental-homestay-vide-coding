import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import {
  AboutCta,
  AboutHero,
  AboutStats,
  AboutStory,
  AboutValues,
} from "@/features/content/components/about-sections";
import { getAllRoomSlugs, getBranches } from "@/features/rooms/api/get-rooms";
import { BranchList } from "@/features/rooms/components/branch-list";

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: "Happy Home: phòng riêng sạch sẽ, đủ tiện nghi cho chuyến đi ngắn ngày.",
};

/** Năm thành lập do chủ nhà cung cấp. */
const FOUNDED_YEAR = "2026";

// Đọc API ở server lúc có yêu cầu: build Docker không gọi được API.
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [branches, roomSlugs] = await Promise.all([getBranches(), getAllRoomSlugs()]);

  return (
    <>
      <AboutHero />
      <PageContainer className="items-stretch gap-14 pt-10 md:gap-[88px] md:pt-[88px]">
        <AboutStory />
        <AboutStats
          foundedYear={FOUNDED_YEAR}
          branchCount={branches.length}
          roomCount={roomSlugs.length}
        />
        <AboutValues />
        <BranchList headingId="gt-co-so" />
        <AboutCta />
      </PageContainer>
    </>
  );
}
