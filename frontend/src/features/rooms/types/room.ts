// Kiểu tạm cho giai đoạn 2, đặt tên theo dự kiến của API.
// Thay bằng kiểu sinh từ backend/openapi.yaml ở việc 3.0.

export type RoomImage = { url: string; alt: string };

export type RoomSummary = {
  slug: string;
  name: string;
  maxGuests: number;
  /** Diện tích m², null khi chưa có số liệu. */
  areaM2: number | null;
  /** Nhãn tiện nghi nổi bật như ban công, bồn tắm. */
  tags: string[];
  /** Giá thấp nhất một đêm, số nguyên đồng. */
  nightlyPriceFrom: number;
  coverImage: RoomImage | null;
};
