// MOCK: thay bằng API ở việc 3.2. Tên, số liệu và giá là dữ liệu giả để dựng giao diện.
import type { Amenity, RoomSummary } from "@/features/rooms/types/room";

export const mockAmenities = [
  { slug: "ban-cong", label: "Ban công" },
  { slug: "bon-tam", label: "Bồn tắm" },
  { slug: "bep", label: "Bếp" },
  { slug: "2-giuong", label: "2 giường" },
  { slug: "may-chieu", label: "Máy chiếu" },
] as const satisfies readonly Amenity[];

const [balcony, bathtub, kitchen, twoBeds, projector] = mockAmenities;

export const mockRooms: RoomSummary[] = [
  {
    slug: "phong-ban-cong",
    code: "P.201",
    name: "Phòng Ban Công",
    maxGuests: 2,
    areaM2: 25,
    amenities: [balcony, kitchen],
    nightlyPriceFrom: 450_000,
    coverImage: null,
  },
  {
    slug: "phong-bon-tam",
    code: "P.301",
    name: "Phòng Bồn Tắm",
    maxGuests: 3,
    areaM2: 30,
    amenities: [bathtub],
    nightlyPriceFrom: 550_000,
    coverImage: null,
  },
  {
    slug: "phong-gia-dinh",
    code: "P.401",
    name: "Phòng Gia Đình",
    maxGuests: 4,
    areaM2: 40,
    amenities: [twoBeds, projector],
    nightlyPriceFrom: 750_000,
    coverImage: null,
  },
  {
    slug: "phong-cua-so",
    code: "P.202",
    name: "Phòng Cửa Sổ",
    maxGuests: 2,
    areaM2: 22,
    amenities: [],
    nightlyPriceFrom: 400_000,
    coverImage: null,
  },
];

/** Phòng giả lập là đã kín khi khách chọn ngày, để dựng giao diện "Đã kín". */
export const mockBookedRoomSlugs = new Set(["phong-cua-so"]);
