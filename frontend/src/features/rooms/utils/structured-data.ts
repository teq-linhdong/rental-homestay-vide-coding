import type { RoomDetail } from "@/features/rooms/types/room";

/** HotelRoom và đường dẫn breadcrumb của trang chi tiết phòng. `siteUrl` không có "/" cuối. */
export function buildRoomStructuredData(room: RoomDetail, siteUrl: string) {
  const url = `${siteUrl}/phong/${encodeURIComponent(room.slug)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HotelRoom",
        name: `${room.name} (${room.code})`,
        url,
        occupancy: { "@type": "QuantitativeValue", maxValue: room.maxGuests },
        ...(room.areaM2 !== null && {
          floorSize: { "@type": "QuantitativeValue", value: room.areaM2, unitCode: "MTK" },
        }),
        containedInPlace: {
          "@type": "LodgingBusiness",
          name: `Happy Home, cơ sở ${room.branch.name}`,
          address: room.branch.address,
        },
        offers: {
          "@type": "Offer",
          price: room.nightlyPriceFrom,
          priceCurrency: "VND",
          url,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Phòng", item: `${siteUrl}/phong` },
          { "@type": "ListItem", position: 3, name: room.code, item: url },
        ],
      },
    ],
  };
}
