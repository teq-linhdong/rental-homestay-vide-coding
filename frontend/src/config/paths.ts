// Đường dẫn theo sơ đồ trang ở docs/design.md mục 11.
// Trang nào chưa làm sẽ trả 404 cho tới việc tương ứng của giai đoạn 2.
export const paths = {
  home: "/",
  rooms: "/phong",
  room: (slug: string) => `/phong/${encodeURIComponent(slug)}`,
  booking: "/dat-phong",
  bookingSent: (code: string) => `/dat-phong/da-gui/${encodeURIComponent(code)}`,
  about: "/gioi-thieu",
  contact: "/lien-he",
  faq: "/cau-hoi-thuong-gap",
  cancellationPolicy: "/chinh-sach/huy-phong",
  privacyPolicy: "/chinh-sach/bao-mat",
  status: "/status",
  adminLogin: "/admin/dang-nhap",
  adminBookings: "/admin/don",
  adminCalendar: "/admin/lich",
  adminRooms: "/admin/phong-va-gia",
  adminSettings: "/admin/cau-hinh",
  adminBooking: (code: string) => `/admin/don/${encodeURIComponent(code)}`,
} as const;
