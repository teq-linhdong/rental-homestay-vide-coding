import { PageContainer } from "@/components/layouts/page-container";
import { RoomListSkeleton } from "@/features/rooms/components/room-list";

export default function Loading() {
  return (
    <PageContainer className="items-stretch">
      <RoomListSkeleton />
    </PageContainer>
  );
}
