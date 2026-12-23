import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { getAmenities, getBranches } from "@/features/rooms/api/get-rooms";
import { RoomFilterBar } from "@/features/rooms/components/room-filter-bar";
import { RoomFilterSidebar } from "@/features/rooms/components/room-filter-sidebar";
import { RoomList, RoomListSkeleton } from "@/features/rooms/components/room-list";
import { RoomListTitle } from "@/features/rooms/components/room-list-title";
import { RoomSearchForm } from "@/features/rooms/components/room-search-form";
import { RoomSearchSheet } from "@/features/rooms/components/room-search-sheet";
import { RoomSortSelect } from "@/features/rooms/components/room-sort-select";
import {
  findBranch,
  parseRoomListSearch,
  toRoomListQuery,
  withKnownBranch,
} from "@/features/rooms/utils/room-search";

export const metadata: Metadata = {
  title: "Danh sách phòng",
  alternates: { canonical: paths.rooms },
  description: "Xem các phòng còn trống theo cơ sở, ngày, số khách, giá và tiện nghi.",
};

// Đọc API ở server lúc có yêu cầu: build Docker không gọi được API.
export const dynamic = "force-dynamic";

export default async function RoomsPage({ searchParams }: PageProps<"/phong">) {
  const [amenities, branches] = await Promise.all([getAmenities(), getBranches()]);
  const search = withKnownBranch(parseRoomListSearch(await searchParams), branches);
  // Đổi bộ lọc thì dựng lại các ô theo URL mới và hiện khung chờ cho danh sách.
  const query = toRoomListQuery(search);

  return (
    <>
      <div className="sticky top-(--header-height) z-10 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 py-3 md:px-6">
          <div className="md:hidden">
            <RoomSearchSheet key={query} search={search} branches={branches} />
          </div>
          <div className="hidden rounded-2xl border bg-card p-3 shadow-sm md:block">
            <RoomSearchForm
              key={query}
              layout="bar"
              id="tim-phong"
              branches={branches}
              defaultSearch={search}
            />
          </div>
          <div className="lg:hidden">
            <RoomFilterBar key={query} amenities={amenities} search={search} />
          </div>
        </div>
      </div>
      <PageContainer className="items-stretch gap-6 pt-4 md:pt-6 lg:grid lg:grid-cols-[260px_1fr] lg:gap-8">
        <div className="hidden lg:block">
          {/* Dưới thanh điều hướng và thanh tìm kiếm ghim (cao khoảng 181px ở máy tính) cộng khoảng cách. */}
          <div className="sticky top-[calc(var(--header-height)+12.5rem)]">
            <RoomFilterSidebar amenities={amenities} search={search} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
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
            <RoomListTitle search={search} branch={findBranch(branches, search.branch)} />
            <div className="hidden lg:block">
              <RoomSortSelect search={search} />
            </div>
          </div>
          <Suspense key={query} fallback={<RoomListSkeleton />}>
            <RoomList search={search} />
          </Suspense>
        </div>
      </PageContainer>
    </>
  );
}
