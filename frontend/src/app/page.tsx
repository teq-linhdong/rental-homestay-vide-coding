import { Suspense } from "react";

import { PageContainer } from "@/components/layouts/page-container";
import { JsonLd } from "@/components/seo/json-ld";
import { env } from "@/config/env";
import { FaqList } from "@/features/content/components/faq-list";
import { faqItems } from "@/features/content/utils/faq-items";
import { BookingSteps } from "@/features/home/components/booking-steps";
import { HomeCta } from "@/features/home/components/home-cta";
import { HomeFaq } from "@/features/home/components/home-faq";
import { HomeHero } from "@/features/home/components/home-hero";
import { getBranches } from "@/features/rooms/api/get-rooms";
import { BranchList } from "@/features/rooms/components/branch-list";
import {
  FeaturedRooms,
  FeaturedRoomsHeader,
  FeaturedRoomsSkeleton,
} from "@/features/rooms/components/featured-rooms";
import { RoomSearchForm } from "@/features/rooms/components/room-search-form";

const SEARCH_ID = "tim-phong";
const HOME_FAQ_COUNT = 3;

// Đọc API ở server lúc có yêu cầu: build Docker không gọi được API.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const branches = await getBranches();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LodgingBusiness",
          name: "Happy Home",
          url: env.SITE_URL,
          areaServed: "Hà Nội",
        }}
      />
      <HomeHero search={<RoomSearchForm id={SEARCH_ID} branches={branches} />} />
      <PageContainer className="items-stretch gap-14 md:gap-20">
        <section aria-labelledby="phong-noi-bat" className="flex flex-col gap-5 md:gap-6">
          <FeaturedRoomsHeader headingId="phong-noi-bat" />
          <Suspense fallback={<FeaturedRoomsSkeleton />}>
            <FeaturedRooms />
          </Suspense>
        </section>
        <BookingSteps />
        <BranchList headingId="cac-co-so" />
        <HomeFaq>
          <FaqList items={faqItems.slice(0, HOME_FAQ_COUNT)} />
        </HomeFaq>
        <HomeCta searchId={SEARCH_ID} />
      </PageContainer>
    </>
  );
}
