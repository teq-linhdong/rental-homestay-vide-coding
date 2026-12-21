// MOCK: thay bằng API ở việc 3.2. Cơ sở, tên, số liệu và giá là dữ liệu giả để dựng giao diện.
// Toạ độ `location` là toạ độ TẠM theo quận, chưa phải vị trí thật của cơ sở.
import type { Amenity, Branch, RoomSummary } from "@/features/rooms/types/room";

export const mockBranches = [
  {
    slug: "ho-tay",
    name: "Hồ Tây",
    district: "Tây Hồ",
    address: "[Số nhà, đường], Tây Hồ, Hà Nội",
    mapUrl: null,
    location: { lat: 21.0583, lng: 105.82 },
  },
  {
    slug: "hoan-kiem",
    name: "Hoàn Kiếm",
    district: "Hoàn Kiếm",
    address: "[Số nhà, đường], Hoàn Kiếm, Hà Nội",
    mapUrl: null,
    location: { lat: 21.0285, lng: 105.8522 },
  },
  {
    slug: "cau-giay",
    name: "Cầu Giấy",
    district: "Cầu Giấy",
    address: "[Số nhà, đường], Cầu Giấy, Hà Nội",
    mapUrl: null,
    location: { lat: 21.0333, lng: 105.794 },
  },
] as const satisfies readonly Branch[];

const [hoTay, hoanKiem, cauGiay] = mockBranches;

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
    branch: hoTay,
    name: "Phòng Ban Công",
    maxGuests: 2,
    areaM2: 25,
    amenities: [balcony, kitchen],
    nightlyPriceFrom: 450_000,
    hourlyPriceFrom: 160_000,
    coverImage: null,
  },
  {
    slug: "phong-bon-tam",
    code: "P.301",
    branch: hoanKiem,
    name: "Phòng Bồn Tắm",
    maxGuests: 3,
    areaM2: 30,
    amenities: [bathtub],
    nightlyPriceFrom: 550_000,
    hourlyPriceFrom: 190_000,
    coverImage: null,
  },
  {
    slug: "phong-gia-dinh",
    code: "P.401",
    branch: cauGiay,
    name: "Phòng Gia Đình",
    maxGuests: 4,
    areaM2: 40,
    amenities: [twoBeds, projector],
    nightlyPriceFrom: 750_000,
    hourlyPriceFrom: 250_000,
    coverImage: null,
  },
  {
    slug: "phong-cua-so",
    code: "P.202",
    branch: hoTay,
    name: "Phòng Cửa Sổ",
    maxGuests: 2,
    areaM2: 22,
    amenities: [],
    nightlyPriceFrom: 400_000,
    hourlyPriceFrom: 140_000,
    coverImage: null,
  },
];

/** Phòng giả lập là đã kín khi khách chọn ngày, để dựng giao diện "Đã kín". */
export const mockBookedRoomSlugs = new Set(["phong-cua-so"]);

/** Nội dung riêng của trang chi tiết; chữ trong ngoặc vuông là chỗ chờ nội dung thật. */
export const mockRoomDetailContent = {
  floor: 2,
  description: "[Vài câu về không gian, ánh sáng, hợp với ai]",
  features: ["Giường [kích thước]", "Wi-Fi", "Điều hòa", "Bếp, tủ lạnh", "Smart TV", "Máy sấy tóc"],
  checkInTime: "14:00",
  checkOutTime: "12:00",
  rules: ["[Hút thuốc, thú cưng, tiếng ồn]"],
  cancellationSummary: "[Hủy phòng: tóm tắt một dòng]",
} as const;

/** Số đêm kể từ hôm nay mà phòng giả lập là đã có khách. Dựng giao diện ngày kín trên lịch. */
export const mockBookedNightOffsets = [4, 5, 11] as const;

/**
 * Đơn theo giờ giả lập: số ngày kể từ hôm nay, giờ bắt đầu và số giờ. Dựng giao diện giờ kín trên lịch.
 * Đơn đêm kín (`mockBookedNightOffsets`) tự chiếm giờ từ lúc nhận phòng tới lúc trả phòng hôm sau.
 */
export const mockBookedHourSlots = [{ dayOffset: 2, startHour: 10, hours: 3 }] as const;
