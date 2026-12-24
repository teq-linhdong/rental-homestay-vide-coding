import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageContainer } from "@/components/layouts/page-container";
import { BookingSent } from "@/features/bookings/components/booking-sent";
import { BOOKING_CODE_PATTERN } from "@/features/bookings/utils/booking-schema";

export const metadata: Metadata = {
  title: "Đã gửi yêu cầu đặt phòng",
  robots: { index: false },
};

export default async function BookingSentPage({ params }: PageProps<"/dat-phong/da-gui/[ma]">) {
  const { ma } = await params;
  if (!BOOKING_CODE_PATTERN.test(ma)) notFound();

  return (
    <PageContainer className="py-6 md:py-10">
      <BookingSent code={ma} />
    </PageContainer>
  );
}
