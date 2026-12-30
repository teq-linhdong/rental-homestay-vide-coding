import { CheckIcon, MapPinIcon, MaximizeIcon, UsersIcon } from "lucide-react";
import Link from "next/link";

import { GoogleMapEmbed } from "@/components/maps/google-map-embed";
import { Badge } from "@/components/ui/badge";
import { paths } from "@/config/paths";
import { getRoomAvailability } from "@/features/rooms/api/get-room-availability";
import { getOtherRooms } from "@/features/rooms/api/get-rooms";
import { RoomAvailability } from "@/features/rooms/components/room-availability";
import { RoomBookingProvider } from "@/features/rooms/components/room-booking-provider";
import { RoomCard } from "@/features/rooms/components/room-card";
import { RoomGallery } from "@/features/rooms/components/room-gallery";
import { RoomMobileBookingBar } from "@/features/rooms/components/room-mobile-booking-bar";
import { RoomPricePanel } from "@/features/rooms/components/room-price-panel";
import type { RoomDetail as RoomDetailData } from "@/features/rooms/types/room";
import {
  DEFAULT_GUESTS,
  describeStay,
  toRoomListQuery,
  type RoomSearch,
} from "@/features/rooms/utils/room-search";
import { ISO_DATE_FORMAT } from "@/lib/dayjs";
import { isRangeFree } from "@/utils/availability";
import { comboWindow, isOvernightAllowed, offeredHourCombos } from "@/utils/combo";
import { hourInVietnam, parseIsoDate, todayInVietnam } from "@/utils/date";
import { formatHour, formatVnd } from "@/utils/format";
import { isSlotAllowed } from "@/utils/hourly";
import { ROOM_TYPE_LABELS } from "@/utils/room-type";

/** Lịch hiển thị trên trang chi tiết tính từ hôm nay, số ngày này. */
const CALENDAR_DAYS = 60;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const headingId = `${title}-tieu-de`.replaceAll(" ", "-");
  return (
    <section aria-labelledby={headingId} className="flex scroll-mt-24 flex-col gap-3">
      <h2 id={headingId} className="text-xl font-bold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Các dòng bảng giá: giá theo ngày (một hay nhiều mức) rồi giá combo. */
function priceRows(room: RoomDetailData): [string, number][] {
  const day = `Theo ngày (${room.checkInTime} – ${room.checkOutTime} hôm sau)`;
  const days: [string, number][] =
    room.priceTiers.length > 1
      ? room.priceTiers.map((tier) => [`Theo ngày · ${tier.label}`, tier.price])
      : [[day, room.nightlyPriceFrom]];
  const combo = room.comboPrices;
  const offered: [string, number | null][] = [
    ["Combo 2h", combo.twoHours],
    ["Combo 3h", combo.threeHours],
    ["Combo 4h", combo.fourHours],
    ["Combo 6h", combo.sixHours],
    ["Combo 7h (10:00 – 21:00)", combo.sevenHours],
    ["Combo đêm (21:00 – 09:00)", combo.overnight],
    // Giá thêm giờ chỉ có nghĩa khi phòng bán combo theo giờ.
    ["Thêm 1 giờ", offeredHourCombos(combo).length > 0 ? combo.extraHour : null],
  ];
  return [...days, ...offered.filter((row): row is [string, number] => row[1] !== null)];
}

/**
 * Chi tiết phòng. Ngày và số khách trên URL được dùng làm giá trị ban đầu của lịch;
 * khoảng ngày chứa đêm đã kín bị bỏ để khách không bắt đầu từ lựa chọn không hợp lệ.
 * Lịch lấy từ API cho `CALENDAR_DAYS` ngày đầu; giá lấy ở phía khách khi chọn ngày.
 */
export async function RoomDetail({ room, search }: { room: RoomDetailData; search: RoomSearch }) {
  const today = todayInVietnam();
  const calendarEnd =
    parseIsoDate(today)?.add(CALENDAR_DAYS, "day").format(ISO_DATE_FORMAT) ?? today;
  const [otherRooms, availability] = await Promise.all([
    getOtherRooms(room.slug),
    getRoomAvailability(room.slug, today, calendarEnd),
  ]);
  const booked = new Set(availability.bookedNights);
  const isDaySearch = search.kind === undefined || search.kind === "night";
  const hasValidDates =
    isDaySearch &&
    search.checkIn !== undefined &&
    search.checkOut !== undefined &&
    isRangeFree(search.checkIn, search.checkOut, booked);
  const hasValidSlot =
    search.hourly !== undefined &&
    isSlotAllowed(
      search.hourly,
      search.combo && offeredHourCombos(room.comboPrices).includes(search.combo)
        ? comboWindow(room.hourly, search.combo)
        : room.hourly,
      availability.bookedHours,
    );
  const hasValidNight =
    search.overnightDate !== undefined &&
    isOvernightAllowed(search.overnightDate, availability.bookedHours, today, hourInVietnam());
  const isStayBooked =
    (isDaySearch &&
      search.checkIn !== undefined &&
      search.checkOut !== undefined &&
      !hasValidDates) ||
    (search.kind === "hour" && search.hourly !== undefined && !hasValidSlot) ||
    (search.kind === "overnight" && search.overnightDate !== undefined && !hasValidNight);
  const stay = describeStay(search);
  const unavailable =
    isStayBooked && stay !== undefined
      ? {
          stay,
          alternativesHref: `${paths.rooms}?${toRoomListQuery({ ...search, branch: undefined })}`,
        }
      : null;
  const defaultGuests = Math.min(search.guests ?? DEFAULT_GUESTS, room.maxGuests);

  return (
    <RoomBookingProvider
      roomSlug={room.slug}
      nightlyPriceFrom={room.nightlyPriceFrom}
      hourlyPriceFrom={room.hourlyPriceFrom}
      hourlyFromHours={room.hourlyFromHours}
      comboPrices={room.comboPrices}
      checkInTime={room.checkInTime}
      checkOutTime={room.checkOutTime}
      hourly={room.hourly}
      bookedHours={availability.bookedHours}
      defaultKind={search.kind ?? "night"}
      defaultSlot={hasValidSlot ? search.hourly : undefined}
      defaultCombo={search.combo}
      defaultOvernightDate={hasValidNight ? search.overnightDate : undefined}
      maxGuests={room.maxGuests}
      bookedNights={availability.bookedNights}
      unavailable={unavailable}
      defaultRange={
        hasValidDates
          ? { from: search.checkIn, to: search.checkOut }
          : { from: undefined, to: undefined }
      }
      defaultGuests={defaultGuests}
    >
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 pt-4 pb-24 md:px-6 md:pt-6 lg:pb-16">
        <nav aria-label="Đường dẫn" className="hidden text-sm text-muted-foreground md:block">
          <ol className="flex gap-1.5">
            <li>
              <Link href={paths.home} className="text-primary-deep underline">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={paths.rooms} className="text-primary-deep underline">
                Phòng
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{room.code}</li>
          </ol>
        </nav>

        <RoomGallery images={room.images} />

        <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
          <div className="flex min-w-0 flex-col gap-8">
            <header className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground">
                  {room.code} · TẦNG {room.floor}
                </p>
                <Badge variant="secondary" className="font-bold tracking-wide uppercase">
                  {ROOM_TYPE_LABELS[room.roomType]}
                </Badge>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">{room.name}</h1>
              <p className="flex items-center gap-1.5 text-primary-deep">
                <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
                Cơ sở {room.branch.name} · {room.branch.district}
              </p>
              <ul
                aria-label="Thông tin phòng"
                className="flex flex-wrap gap-2 text-sm text-muted-foreground"
              >
                <li className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1">
                  <UsersIcon aria-hidden="true" className="size-4" />
                  Tối đa {room.maxGuests} khách
                </li>
                {room.areaM2 !== null && (
                  <li className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1">
                    <MaximizeIcon aria-hidden="true" className="size-4" />
                    {room.areaM2} m²
                  </li>
                )}
                <li className="rounded-md bg-muted px-2.5 py-1">
                  Nhận {room.checkInTime} · Trả {room.checkOutTime}
                </li>
                {offeredHourCombos(room.comboPrices).length > 0 && (
                  <li className="rounded-md bg-muted px-2.5 py-1">
                    Combo {formatHour(room.hourly.openHour)}–{formatHour(room.hourly.closeHour)}
                  </li>
                )}
              </ul>
              {room.amenities.length > 0 && (
                <ul aria-label="Tiện nghi nổi bật" className="flex flex-wrap gap-2">
                  {room.amenities.map((amenity) => (
                    <li key={amenity.slug}>
                      <Badge variant="secondary">{amenity.label}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </header>

            <Section title="Mô tả">
              <p className="text-muted-foreground">{room.description}</p>
            </Section>

            <Section title="Tiện nghi trong phòng">
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                {room.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-primary-deep" />
                    {feature}
                  </li>
                ))}
              </ul>
            </Section>

            <RoomAvailability />

            <Section title="Bảng giá">
              <dl className="divide-y rounded-xl border bg-card">
                {priceRows(room).map(([label, price]) => (
                  <div key={label} className="flex justify-between gap-3 px-4 py-3">
                    <dt>{label}</dt>
                    <dd className="font-semibold">{formatVnd(price)}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section title="Nội quy và hủy phòng">
              <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
                {room.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
                <li>{room.cancellationSummary}</li>
              </ul>
              <Link
                href={paths.cancellationPolicy}
                className="font-semibold text-primary-deep underline"
              >
                Xem chính sách hủy phòng
              </Link>
            </Section>

            <Section title="Vị trí">
              <GoogleMapEmbed
                location={room.branch.location}
                address={room.branch.address}
                title={`Bản đồ cơ sở ${room.branch.name}`}
                className="aspect-[16/9] rounded-xl"
              />
              <p>{room.branch.address}</p>
              {room.branch.mapUrl && (
                <a href={room.branch.mapUrl} className="font-semibold text-primary-deep underline">
                  Mở Google Maps
                </a>
              )}
            </Section>
          </div>

          <aside aria-label="Đặt phòng" className="hidden lg:block">
            <RoomPricePanel />
          </aside>
        </div>

        {otherRooms.length > 0 && (
          <Section title="Phòng khác">
            <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
              {otherRooms.map((other) => (
                <li key={other.slug}>
                  <RoomCard room={other} kind={search.kind ?? "night"} />
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      <RoomMobileBookingBar />
    </RoomBookingProvider>
  );
}
