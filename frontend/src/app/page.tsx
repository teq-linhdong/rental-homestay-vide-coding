import { Suspense } from "react";

import { PageContainer } from "@/components/layouts/page-container";
import { BookingSteps } from "@/features/home/components/booking-steps";
import { HomeCta } from "@/features/home/components/home-cta";
import { HomeFaq } from "@/features/home/components/home-faq";
import { HomeHero } from "@/features/home/components/home-hero";
import { HomeLocation } from "@/features/home/components/home-location";
import {
  FeaturedRooms,
  FeaturedRoomsHeader,
  FeaturedRoomsSkeleton,
} from "@/features/rooms/components/featured-rooms";
import { RoomSearchForm } from "@/features/rooms/components/room-search-form";

const SEARCH_ID = "tim-phong";

export default function HomePage() {
  return (
    <>
      <HomeHero search={<RoomSearchForm id={SEARCH_ID} />} />
      <PageContainer className="items-stretch gap-14 md:gap-20">
        <section aria-labelledby="phong-noi-bat" className="flex flex-col gap-5 md:gap-6">
          <FeaturedRoomsHeader headingId="phong-noi-bat" />
          <Suspense fallback={<FeaturedRoomsSkeleton />}>
            <FeaturedRooms />
          </Suspense>
        </section>
        <BookingSteps />
        <HomeLocation />
        <HomeFaq />
        <HomeCta searchId={SEARCH_ID} />
      </PageContainer>
    </>
  );
}
