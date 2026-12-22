import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { ContentPage } from "@/features/content/components/content-page";
import { cn } from "@/utils/cn";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: "Happy Home thu thập và dùng thông tin của khách như thế nào.",
};

const sections = [
  {
    id: "thu-thap",
    title: "Thông tin chúng tôi thu thập",
    body: "Khi bạn gửi yêu cầu đặt phòng, chúng tôi nhận: họ tên, số điện thoại, email (bắt buộc, để gửi xác nhận đơn), và ghi chú nếu bạn nhập. Chúng tôi không thu thông tin thanh toán ở bước này.",
  },
  {
    id: "muc-dich",
    title: "Mục đích sử dụng",
    body: "Chỉ để liên hệ xác nhận và phục vụ đơn đặt phòng của bạn. [Xác nhận lại với chủ nhà]",
  },
  {
    id: "luu-tru",
    title: "Lưu trữ và chia sẻ",
    body: "[Lưu thông tin trong bao lâu] · [Có chia sẻ cho bên thứ ba không, nếu có thì là ai và vì mục đích gì]",
  },
  {
    id: "quyen",
    title: "Quyền của bạn",
    body: "Bạn có thể yêu cầu xem, sửa hoặc xóa thông tin của mình. [Cách gửi yêu cầu và thời hạn trả lời]",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <ContentPage
      title="Chính sách bảo mật"
      intro="Happy Home thu thập và dùng thông tin của bạn như thế nào."
      isDraft
      wide
    >
      <nav aria-label="Trong trang" className="md:hidden">
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {sections.map((section) => (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                className="inline-block rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground hover:border-primary-deep"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-16">
        <nav aria-label="Mục lục" className="hidden md:sticky md:top-28 md:block md:self-start">
          <ul className="flex flex-col gap-1 border-l-2 border-border">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "-ml-0.5 px-4 py-2.5 hover:text-foreground",
                    index === 0 && "border-l-2 border-primary font-semibold text-primary-deep",
                  )}
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-tieu-de`}
              className="flex scroll-mt-28 flex-col gap-3"
            >
              <h2 id={`${section.id}-tieu-de`} className="text-xl font-bold tracking-tight">
                {section.title}
              </h2>
              <p className="leading-7 text-foreground">{section.body}</p>
            </section>
          ))}
        </div>
      </div>

      <section
        aria-labelledby="bao-mat-chua-ro"
        className="flex w-full flex-col gap-4 rounded-2xl bg-primary-deep p-6 text-primary-deep-foreground md:flex-row md:items-center md:justify-between md:p-10"
      >
        <div className="flex flex-col gap-2">
          <h2 id="bao-mat-chua-ro" className="text-xl font-bold tracking-tight md:text-2xl">
            Có câu hỏi về dữ liệu của bạn?
          </h2>
          <p className="text-primary-deep-foreground/85">
            Gửi yêu cầu qua trang liên hệ, chúng tôi trả lời trong [thời gian trả lời].
          </p>
        </div>
        <Button asChild variant="accent" size="lg" className="self-start md:self-auto">
          <Link href={paths.contact}>Xem liên hệ</Link>
        </Button>
      </section>
    </ContentPage>
  );
}
