"use client";

import { PageContainer } from "@/components/layouts/page-container";
import { RoomListError } from "@/features/rooms/components/room-list-error";

export default function RoomsError({ retry }: { error: Error; retry: () => void }) {
  return (
    <PageContainer className="items-stretch">
      <RoomListError onRetry={retry} />
    </PageContainer>
  );
}
