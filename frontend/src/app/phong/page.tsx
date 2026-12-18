import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { getAmenities } from "@/features/rooms/api/get-rooms";
import { AmenityFilter } from "@/features/rooms/components/amenity-filter";
import { RoomList, RoomListSkeleton } from "@/features/rooms/components/room-list";
import { RoomListTitle } from "@/features/rooms/components/room-list-title";
import { RoomSearchForm } from "@/features/rooms/components/room-search-form";
import { RoomSearchSheet } from "@/features/rooms/components/room-search-sheet";
import { RoomSortSelect } from "@/features/rooms/components/room-sort-select";
import { parseRoomListSearch, toRoomListQuery } from "@/features/rooms/utils/room-search";

export const metadata: Metadata = {
  title: "Danh sách phòng",
  description: "Xem các phòng còn trống theo ngày, số khách, giá và tiện nghi.",
};

export default async function RoomsPage({ searchParams }: PageProps<"/phong">) {
  const search = parseRoomListSearch(await searchParams);
  const amenities = await getAmenities();
  // Đổi bộ lọc thì dựng lại form và hiện khung chờ cho danh sách.
  const query = toRoomListQuery(search);

  return (
    <>
      <div className="hidden border-b bg-card md:block">
        <div className="mx-auto max-w-[1200px] px-6 py-4">
          <RoomSearchForm key={query} layout="bar" id="tim-phong" defaultSearch={search} />
        </div>
      </div>
      <PageContainer className="items-stretch gap-5 pt-4 md:pt-6">
        <div className="md:hidden">
          <RoomSearchSheet key={query} search={search} />
        </div>
        <nav aria-label="Đường dẫn" className="hidden text-sm text-muted-foreground md:block">
          <ol className="flex gap-1.5">
            <li>
              <Link href={paths.home} className="text-primary-deep underline">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">Phòng</li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RoomListTitle search={search} />
          <RoomSortSelect search={search} />
        </div>
        <AmenityFilter amenities={amenities} search={search} />
        <Suspense key={query} fallback={<RoomListSkeleton />}>
          <RoomList search={search} />
        </Suspense>
      </PageContainer>
    </>
  );
}
