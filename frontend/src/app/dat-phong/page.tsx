import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { BookingFlow } from "@/features/bookings/components/booking-flow";
import { BookingInvalid } from "@/features/bookings/components/booking-invalid";
import type { QuoteRequest } from "@/features/rooms/api/get-room-quote";
import { getRoomQuoteOnServer } from "@/features/rooms/api/get-room-quote-server";
import { getRoom } from "@/features/rooms/api/get-rooms";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";
import { isBookingAllowed, parseBookingQuery } from "@/features/rooms/utils/room-stay";
import { hourInVietnam, todayInVietnam } from "@/utils/date";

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
  // Giá do API báo; trang không tự tính tổng tiền.
  const quoteRequest: QuoteRequest =
    stay.kind === "night"
      ? { kind: "night", checkIn: stay.checkIn, checkOut: stay.checkOut }
      : { kind: "hour", date: stay.date, startHour: stay.startHour, hours: stay.hours };
  const quote = await getRoomQuoteOnServer(room.slug, quoteRequest);

  if (quote.status === "booked") {
    return (
      <PageContainer>
        <BookingInvalid backHref={paths.rooms} />
      </PageContainer>
    );
  }
  if (quote.status !== "ok") {
    return (
      <PageContainer>
        <BookingInvalid
          title="Chưa tính được giá"
          description="Hệ thống chưa báo được giá cho khoảng này. Hãy thử lại sau hoặc chọn ngày khác."
        />
      </PageContainer>
    );
  }

  const price = {
    total: quote.quote.totalPrice,
    label: quote.quote.kind === "hour" ? `${quote.quote.hours} giờ` : `${quote.quote.nights} đêm`,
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
