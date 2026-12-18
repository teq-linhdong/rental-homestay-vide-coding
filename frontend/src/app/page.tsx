import { Suspense } from "react";

import { PageContainer } from "@/components/layouts/page-container";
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

export default async function HomePage() {
  const branches = await getBranches();

  return (
    <>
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
        <HomeFaq />
        <HomeCta searchId={SEARCH_ID} />
      </PageContainer>
    </>
  );
}
