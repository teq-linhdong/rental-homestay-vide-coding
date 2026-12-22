export const faqGroups = [
  { id: "dat-phong", title: "Đặt phòng và thanh toán" },
  { id: "nhan-tra", title: "Nhận và trả phòng" },
  { id: "trong-o", title: "Trong thời gian ở" },
] as const;

export type FaqGroupId = (typeof faqGroups)[number]["id"];

export type FaqItem = { question: string; answer: string; group: FaqGroupId };

// Nội dung tạm: chữ trong ngoặc vuông là chỗ chờ chủ nhà cung cấp thông tin thật.
export const faqItems: FaqItem[] = [
  {
    group: "dat-phong",
    question: "Đặt phòng xong có phải trả tiền ngay không?",
    answer:
      "Chưa. Bạn gửi yêu cầu, chủ nhà sẽ gọi xác nhận. Cách thanh toán sẽ được báo khi xác nhận [chờ chốt].",
  },
  {
    group: "dat-phong",
    question: "Yêu cầu đặt phòng được giữ chỗ bao lâu?",
    answer:
      "Phòng được giữ cho bạn trong [12 giờ] kể từ lúc gửi yêu cầu, trong lúc chờ chủ nhà xác nhận [chờ chốt].",
  },
  {
    group: "dat-phong",
    question: "Hủy phòng thế nào?",
    answer: "[Quy định hủy phòng]. Chi tiết ở trang Chính sách hủy phòng.",
  },
  {
    group: "nhan-tra",
    question: "Giờ nhận và trả phòng là mấy giờ?",
    answer:
      "Nhận phòng từ [giờ], trả phòng trước [giờ]. Cần nhận sớm hoặc trả muộn, hãy ghi chú khi gửi yêu cầu.",
  },
  {
    group: "nhan-tra",
    question: "Tôi muốn đổi ngày thì làm sao?",
    answer: "[Cách đổi ngày: gọi chủ nhà hay hủy rồi đặt lại].",
  },
  {
    group: "trong-o",
    question: "Có chỗ gửi xe không?",
    answer: "[Có hay không, phí, số chỗ].",
  },
  {
    group: "trong-o",
    question: "Phòng có cho phép thú cưng, hút thuốc không?",
    answer: "[Nội quy thú cưng, hút thuốc].",
  },
];
