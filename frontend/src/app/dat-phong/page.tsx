import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { BookingFlow } from "@/features/bookings/components/booking-flow";
import { BookingInvalid } from "@/features/bookings/components/booking-invalid";
import { getRoom } from "@/features/rooms/api/get-rooms";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";
import { isBookingAllowed, parseBookingQuery } from "@/features/rooms/utils/room-stay";
import { countNights, todayInVietnam } from "@/utils/date";

export const metadata: Metadata = {
  title: "Gửi yêu cầu đặt phòng",
  robots: { index: false },
};

export default async function BookingPage({ searchParams }: PageProps<"/dat-phong">) {
  const query = parseBookingQuery(await searchParams);
  const room = query ? await getRoom(query.roomSlug) : null;
  const nights = query ? countNights(query.checkIn, query.checkOut) : null;

  if (!query || !room || nights === null || !isBookingAllowed(query, room, todayInVietnam())) {
    return (
      <PageContainer>
        <BookingInvalid />
      </PageContainer>
    );
  }

  const stay = { checkIn: query.checkIn, checkOut: query.checkOut, guests: query.guests };
  const stayQuery = toRoomListQuery(stay);

  return (
    <PageContainer className="items-stretch py-6 md:py-10">
      <BookingFlow
        roomSlug={room.slug}
        roomName={room.name}
        roomCode={room.code}
        branchName={room.branch.name}
        nightlyPrice={room.nightlyPriceFrom}
        nights={nights}
        {...stay}
        changeDatesHref={`${paths.room(room.slug)}?${stayQuery}`}
        otherRoomsHref={`${paths.rooms}?${stayQuery}`}
      />
    </PageContainer>
  );
}
