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

const baseRooms: RoomSummary[] = [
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

/**
 * Thêm phòng để duyệt phân trang (tổng 26 phòng, 4 trang với 8 phòng mỗi trang). Mỗi dòng:
 * slug, tên, cơ sở, số khách, diện tích, tiện nghi nổi bật, giá đêm thấp nhất, giá giờ thấp nhất.
 */
const extraRoomRows = [
  ["phong-goc-pho", "Phòng Góc Phố", hoanKiem, 2, 24, [balcony], 480_000, 170_000],
  ["phong-vuon-xanh", "Phòng Vườn Xanh", hoTay, 3, 28, [balcony, bathtub], 620_000, 210_000],
  ["phong-anh-sang", "Phòng Ánh Sáng", cauGiay, 2, 23, [], 420_000, 150_000],
  ["phong-bep-nho", "Phòng Bếp Nhỏ", cauGiay, 2, 26, [kitchen], 500_000, 175_000],
  ["phong-huong-ho", "Phòng Hướng Hồ", hoTay, 2, 27, [balcony], 680_000, 230_000],
  ["phong-hai-giuong", "Phòng Hai Giường", hoanKiem, 4, 35, [twoBeds], 700_000, 240_000],
  ["phong-chieu-phim", "Phòng Chiếu Phim", cauGiay, 3, 30, [projector], 580_000, 200_000],
  ["phong-co-dien", "Phòng Cổ Điển", hoanKiem, 2, 25, [bathtub], 520_000, 180_000],
  ["phong-xanh-la", "Phòng Xanh Lá", hoTay, 2, 21, [], 390_000, 135_000],
  ["phong-hoang-hon", "Phòng Hoàng Hôn", hoTay, 3, 32, [balcony, kitchen], 650_000, 220_000],
  ["phong-doc-lap", "Phòng Độc Lập", cauGiay, 2, 24, [kitchen], 450_000, 160_000],
  ["phong-sum-hop", "Phòng Sum Họp", hoanKiem, 5, 45, [twoBeds, kitchen], 850_000, 280_000],
  ["phong-yen-tinh", "Phòng Yên Tĩnh", hoTay, 2, 22, [], 410_000, 145_000],
  ["phong-gac-lung", "Phòng Gác Lửng", hoanKiem, 3, 29, [balcony], 560_000, 195_000],
  ["phong-thu-gian", "Phòng Thư Giãn", cauGiay, 2, 26, [bathtub], 530_000, 185_000],
  ["phong-nang-som", "Phòng Nắng Sớm", hoTay, 2, 23, [balcony], 470_000, 165_000],
  ["phong-ban-be", "Phòng Bạn Bè", cauGiay, 4, 38, [twoBeds, projector], 780_000, 260_000],
  ["phong-khu-pho-co", "Phòng Khu Phố Cổ", hoanKiem, 2, 20, [], 430_000, 150_000],
  ["phong-ngam-mua", "Phòng Ngắm Mưa", hoTay, 2, 25, [balcony, bathtub], 640_000, 215_000],
  ["phong-tiet-kiem", "Phòng Tiết Kiệm", cauGiay, 2, 18, [], 350_000, 120_000],
  [
    "phong-cao-cap",
    "Phòng Cao Cấp",
    hoanKiem,
    3,
    42,
    [balcony, bathtub, kitchen],
    900_000,
    300_000,
  ],
  ["phong-sau-nha", "Phòng Sau Nhà", cauGiay, 2, 22, [], 380_000, 130_000],
] as const;

const extraRooms: RoomSummary[] = extraRoomRows.map(
  (
    [slug, name, branch, maxGuests, areaM2, amenities, nightlyPriceFrom, hourlyPriceFrom],
    index,
  ) => ({
    slug,
    code: `P.${501 + index}`,
    branch,
    name,
    maxGuests,
    areaM2,
    amenities: [...amenities],
    nightlyPriceFrom,
    hourlyPriceFrom,
    coverImage: null,
  }),
);

export const mockRooms: RoomSummary[] = [...baseRooms, ...extraRooms];

/** Số phòng mỗi trang của API giả. API thật quyết định số này; frontend đọc từ `pageSize` trả về. */
export const MOCK_ROOMS_PAGE_SIZE = 8;

/**
 * Phòng giả lập là đã kín khi khách chọn ngày, để dựng giao diện "Đã kín": nhiều phòng, rải ở cả
 * các trang để xem cả hai trạng thái.
 */
export const mockBookedRoomSlugs = new Set([
  "phong-cua-so",
  "phong-bon-tam",
  "phong-vuon-xanh",
  "phong-bep-nho",
  "phong-hai-giuong",
  "phong-xanh-la",
  "phong-sum-hop",
  "phong-gac-lung",
  "phong-ban-be",
  "phong-ngam-mua",
  "phong-cao-cap",
]);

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

/** Phòng giả lập "đã kín": kín từ hôm nay tới hết một năm, nên ngày nào khách chọn cũng không đặt được. */
export const mockFullyBookedNightOffsets = Array.from({ length: 366 }, (_, offset) => offset);
