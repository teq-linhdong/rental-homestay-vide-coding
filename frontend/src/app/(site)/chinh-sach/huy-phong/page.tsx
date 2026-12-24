import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { ContentPage, ContentSection } from "@/features/content/components/content-page";

export const metadata: Metadata = {
  title: "Chính sách hủy phòng",
  description: "Quy định hủy và đổi ngày khi thuê phòng Happy Home.",
};

const refundRows = [
  { when: "Trước 3 ngày nhận phòng", refund: "100%" },
  { when: "Từ 1 đến 2 ngày trước khi nhận phòng", refund: "50%" },
  { when: "Trong ngày nhận phòng, hoặc không đến", refund: "Không hoàn" },
];

export default function CancellationPolicyPage() {
  return (
    <ContentPage
      title="Chính sách hủy phòng"
      intro="Hủy càng sớm càng được hoàn nhiều tiền. Mốc tính theo ngày nhận phòng."
      isDraft
      wide
    >
      <div className="grid gap-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-16">
        <nav aria-label="Trong trang" className="hidden md:sticky md:top-28 md:block md:self-start">
          <ul className="flex flex-col gap-1 border-l-2 border-border">
            <li>
              <a
                href="#muc-moc"
                className="-ml-0.5 border-l-2 border-primary px-4 py-2.5 font-semibold text-primary-deep"
              >
                Mốc hoàn tiền
              </a>
            </li>
            <li>
              <a href="#muc-doi" className="-ml-0.5 px-4 py-2.5 hover:text-foreground">
                Đổi ngày
              </a>
            </li>
            <li>
              <a href="#muc-cho" className="-ml-0.5 px-4 py-2.5 hover:text-foreground">
                Đơn chờ xác nhận
              </a>
            </li>
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          <section id="muc-moc" aria-labelledby="muc-moc-tieu-de" className="flex flex-col gap-4">
            <h2 id="muc-moc-tieu-de" className="text-xl font-bold tracking-tight">
              Mốc hoàn tiền
            </h2>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full border-collapse text-left">
                <caption className="p-3 text-left text-sm text-muted-foreground">
                  Tính theo thời điểm gửi yêu cầu hủy.
                </caption>
                <thead className="bg-secondary text-secondary-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-sm font-semibold">
                      Hủy khi nào
                    </th>
                    <th scope="col" className="w-40 px-5 py-3 text-sm font-semibold">
                      Hoàn tiền
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {refundRows.map((row) => (
                    <tr key={row.when} className="border-t border-border">
                      <td className="px-5 py-4">{row.when}</td>
                      <td
                        className={
                          row.refund === "Không hoàn"
                            ? "px-5 py-4 font-semibold text-muted-foreground"
                            : "px-5 py-4 font-semibold text-primary-deep"
                        }
                      >
                        {row.refund}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground">
              Đơn theo giờ tính theo số giờ trước giờ nhận phòng: hủy trước 72 giờ hoàn 100%; từ 24
              đến 72 giờ hoàn 50%; dưới 24 giờ không hoàn.
            </p>
          </section>

          <div id="muc-doi">
            <ContentSection title="Đổi ngày">
              <p>
                Được đổi ngày miễn phí một lần, trước 3 ngày nhận phòng, nếu còn phòng trống. Sau
                mốc đó, hoặc đổi lần thứ hai trở đi, hãy hủy và đặt lại theo mốc hoàn tiền ở trên.
              </p>
            </ContentSection>
          </div>

          <div id="muc-cho">
            <ContentSection title="Đơn chờ xác nhận">
              <p>
                Đơn chưa được chủ nhà xác nhận có thể hủy miễn phí cho đến khi chủ nhà xác nhận.
                Chúng tôi không thu tiền cọc, nên hủy không mất tiền cọc.
              </p>
            </ContentSection>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="huy-chua-ro"
        className="flex w-full flex-col gap-4 rounded-2xl bg-primary-deep p-6 text-primary-deep-foreground md:flex-row md:items-center md:justify-between md:p-10"
      >
        <div className="flex flex-col gap-2">
          <h2 id="huy-chua-ro" className="text-xl font-bold tracking-tight md:text-2xl">
            Chưa rõ điều kiện của bạn?
          </h2>
          <p className="text-primary-deep-foreground/85">
            Gọi chủ nhà trước khi hủy để biết số tiền hoàn chính xác.
          </p>
        </div>
        <Button asChild variant="accent" size="lg" className="self-start md:self-auto">
          <Link href={paths.contact}>Xem liên hệ</Link>
        </Button>
      </section>
    </ContentPage>
  );
}
