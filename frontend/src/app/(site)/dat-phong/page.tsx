import type { Metadata } from "next";

import { PageContainer } from "@/components/layouts/page-container";
import { paths } from "@/config/paths";
import { BookingFlow } from "@/features/bookings/components/booking-flow";
import { BookingInvalid } from "@/features/bookings/components/booking-invalid";
import type { QuoteRequest } from "@/features/rooms/api/get-room-quote";
import { getRoomQuoteOnServer } from "@/features/rooms/api/get-room-quote-server";
import { getRoom } from "@/features/rooms/api/get-rooms";
import type { RoomQuote } from "@/features/rooms/types/room";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";
import { isBookingAllowed, parseBookingQuery } from "@/features/rooms/utils/room-stay";
import { COMBO_LABELS, comboForHours, describeCombo } from "@/utils/combo";
import { hourInVietnam, todayInVietnam } from "@/utils/date";

export const metadata: Metadata = {
  title: "Gửi yêu cầu đặt phòng",
  robots: { index: false },
};

/** Dòng giải thích tổng tiền theo báo giá của API. */
function describeQuote(quote: RoomQuote): string {
  if (quote.kind === "night") return `${quote.nights} đêm`;
  if (quote.kind === "overnight") return COMBO_LABELS.overnight;
  const applied =
    quote.appliedCombo === "day"
      ? "giá một ngày"
      : describeCombo(quote.appliedCombo, quote.extraHours);
  return `${quote.hours} giờ · ${applied}`;
}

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

  const { stay, combo } = query;
  // Giá do API báo; trang không tự tính tổng tiền.
  let quoteRequest: QuoteRequest;
  if (stay.kind === "night") quoteRequest = stay;
  else if (stay.kind === "overnight") quoteRequest = stay;
  else quoteRequest = { ...stay, combo };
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

  const searchStay =
    stay.kind === "hour"
      ? { kind: stay.kind, hourly: stay, combo: combo ?? comboForHours(stay.startHour, stay.hours) }
      : stay.kind === "overnight"
        ? { kind: stay.kind, overnightDate: stay.date }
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
        priceLabel={describeQuote(quote.quote)}
        total={quote.quote.totalPrice}
        changeDatesHref={`${paths.room(room.slug)}?${stayQuery}`}
        otherRoomsHref={`${paths.rooms}?${stayQuery}`}
      />
    </PageContainer>
  );
}
