import Link from "next/link";

import { paths } from "@/config/paths";

// Câu trả lời thật làm ở việc 2.8 cùng trang câu hỏi thường gặp.
const questions = [
  "Giờ nhận và trả phòng là mấy giờ?",
  "Hủy phòng thế nào?",
  "Có chỗ gửi xe không?",
];

export function HomeFaq() {
  return (
    <section aria-labelledby="hoi-dap" className="flex w-full flex-col gap-4">
      <h2 id="hoi-dap" className="text-2xl font-bold tracking-tight md:text-3xl">
        Câu hỏi thường gặp
      </h2>
      <div className="w-full border-t border-border">
        {questions.map((question) => (
          <details key={question} className="group border-b border-border">
            <summary className="flex min-h-13 cursor-pointer list-none items-center gap-3 rounded-md font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
              <span
                aria-hidden="true"
                className="text-xs transition-transform group-open:rotate-90"
              >
                ▶
              </span>
              {question}
            </summary>
            <p className="pb-4 pl-6 text-muted-foreground">Đang cập nhật.</p>
          </details>
        ))}
      </div>
      <Link
        href={paths.faq}
        className="inline-flex min-h-11 items-center rounded-md font-semibold text-primary-deep underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Xem tất cả câu hỏi
      </Link>
    </section>
  );
}
