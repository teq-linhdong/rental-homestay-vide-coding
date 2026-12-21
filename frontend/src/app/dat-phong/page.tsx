import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { BookingFlow } from "@/features/bookings/components/booking-flow";
import { BookingInvalid } from "@/features/bookings/components/booking-invalid";
import { getRoom } from "@/features/rooms/api/get-rooms";
import { estimateHourlyTotal } from "@/features/rooms/utils/hourly-price";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";
import { isBookingAllowed, parseBookingQuery } from "@/features/rooms/utils/room-stay";
import { countNights, hourInVietnam, todayInVietnam } from "@/utils/date";
import { formatVnd } from "@/utils/format";

export const metadata: Metadata = {
  title: "Gửi yêu cầu đặt phòng",
  robots: { index: false },
};

export default async function BookingPage({ searchParams }: PageProps<"/dat-phong">) {
  const query = parseBookingQuery(await searchParams);
  const room = query ? await getRoom(query.roomSlug) : null;

  if (!query || !room || !isBookingAllowed(query, room, todayInVietnam(), hourInVietnam())) {
    return (
      <PageContainer>
        <BookingInvalid />
      </PageContainer>
    );
  }

  const { stay } = query;
  // Giai đoạn 2: tổng tiền tạm tính để dựng giao diện; giá thật do API quyết định (việc 3.5).
  const nights = stay.kind === "night" ? (countNights(stay.checkIn, stay.checkOut) ?? 0) : 0;
  const price =
    stay.kind === "hour"
      ? {
          total: estimateHourlyTotal(room.hourly, stay.hours, room.nightlyPriceFrom),
          label: `${stay.hours} giờ`,
        }
      : {
          total: room.nightlyPriceFrom * nights,
          label: `${formatVnd(room.nightlyPriceFrom)} × ${nights} đêm`,
        };
  const searchStay =
    stay.kind === "hour"
      ? { kind: "hour" as const, hourly: stay }
      : { checkIn: stay.checkIn, checkOut: stay.checkOut };
  const stayQuery = toRoomListQuery({ ...searchStay, guests: query.guests });

  return (
    <PageContainer className="items-stretch py-6 md:py-10">
      <BookingFlow
        roomSlug={room.slug}
        roomName={room.name}
        roomCode={room.code}
        branchName={room.branch.name}
        stay={stay}
        guests={query.guests}
        priceLabel={price.label}
        total={price.total}
        changeDatesHref={`${paths.room(room.slug)}?${stayQuery}`}
        otherRoomsHref={`${paths.rooms}?${stayQuery}`}
      />
    </PageContainer>
  );
}
