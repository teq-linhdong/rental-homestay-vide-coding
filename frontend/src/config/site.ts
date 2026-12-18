import { paths } from "@/config/paths";

export type NavItem = { label: string; href: string };

type NavGroup = { title: string; items: NavItem[] };

// Thông tin liên hệ thật chưa có. Giá trị null hiện thành "Đang cập nhật".
type Contact = { address: string | null; phone: string | null; mapUrl: string | null };

const contact: Contact = { address: null, phone: null, mapUrl: null };

const mainNav: NavItem[] = [
  { label: "Trang chủ", href: paths.home },
  { label: "Phòng", href: paths.rooms },
  { label: "Giới thiệu", href: paths.about },
  { label: "Câu hỏi", href: paths.faq },
  { label: "Liên hệ", href: paths.contact },
];

const footerNav: NavGroup[] = [
  {
    title: "Thông tin",
    items: [
      { label: "Giới thiệu", href: paths.about },
      { label: "Câu hỏi thường gặp", href: paths.faq },
      { label: "Liên hệ", href: paths.contact },
    ],
  },
  {
    title: "Chính sách",
    items: [
      { label: "Chính sách hủy phòng", href: paths.cancellationPolicy },
      { label: "Chính sách bảo mật", href: paths.privacyPolicy },
    ],
  },
];

export const site = { name: "Happy Home", contact, mainNav, footerNav };
