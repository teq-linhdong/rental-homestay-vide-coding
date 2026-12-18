// MOCK: thay bằng API ở việc 3.2. Tên, số liệu và giá là dữ liệu giả để dựng giao diện.
import type { RoomSummary } from "@/features/rooms/types/room";

export const mockRooms: RoomSummary[] = [
  {
    slug: "phong-ban-cong",
    name: "Phòng Ban Công",
    maxGuests: 2,
    areaM2: 25,
    tags: ["Ban công", "Bếp"],
    nightlyPriceFrom: 450_000,
    coverImage: null,
  },
  {
    slug: "phong-bon-tam",
    name: "Phòng Bồn Tắm",
    maxGuests: 3,
    areaM2: 30,
    tags: ["Bồn tắm"],
    nightlyPriceFrom: 550_000,
    coverImage: null,
  },
  {
    slug: "phong-gia-dinh",
    name: "Phòng Gia Đình",
    maxGuests: 4,
    areaM2: 40,
    tags: ["2 giường", "Cửa sổ"],
    nightlyPriceFrom: 750_000,
    coverImage: null,
  },
];
