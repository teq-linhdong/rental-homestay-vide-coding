import { MapPinIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";

import { GoogleMapEmbed } from "@/components/maps/google-map-embed";
import { Reveal, RevealLine } from "@/components/motion/reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";
import { toTelHref } from "@/features/content/utils/tel-href";

type ContactBranch = {
  slug: string;
  name: string;
  address: string;
  mapUrl: string | null;
  location: { lat: number; lng: number } | null;
  /** Đường dẫn sang danh sách phòng của cơ sở, do trang `app` tính sẵn. */
  roomsHref: string;
};

/** Số điện thoại chung trong một khối nền xanh. Chưa có số thì ghi "Đang cập nhật", không hiện nút gọi. */
export function ContactPhone({ phone }: { phone: string | null }) {
  return (
    <section
      aria-labelledby="lien-he-dien-thoai"
      className="flex flex-col gap-4 rounded-2xl bg-primary-deep px-5 py-6 text-primary-deep-foreground md:flex-row md:items-center md:justify-between md:gap-8 md:rounded-[20px] md:px-12 md:py-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="lien-he-dien-thoai"
          className="text-[13px] font-semibold tracking-[0.04em] text-primary-deep-foreground/80 uppercase md:text-base"
        >
          Số điện thoại chung
        </h2>
        {phone ? (
          <p className="text-[30px] leading-[1.15] font-bold tracking-tight text-white md:text-[40px] md:leading-[1.1]">
            {phone}
          </p>
        ) : (
          <p className="text-[30px] leading-[1.15] font-bold tracking-tight text-white md:text-[40px] md:leading-[1.1]">
            Đang cập nhật
          </p>
        )}
        <p className="text-[13px] text-primary-deep-foreground/85 md:text-[15px]">
          [Giờ chủ nhà trả lời điện thoại]
        </p>
      </div>
      {phone && (
        <a
          href={toTelHref(phone)}
          className={buttonVariants({
            size: "lg",
            className: "h-12 w-full rounded-[10px] px-4 text-base md:w-auto md:px-6",
          })}
        >
          <PhoneIcon aria-hidden="true" className="size-[18px]" />
          Gọi ngay
        </a>
      )}
    </section>
  );
}

/** Các cơ sở: bản đồ một bên, địa chỉ và nút một bên (máy tính); xếp dọc trên điện thoại. */
export function ContactBranches({ branches }: { branches: ContactBranch[] }) {
  return (
    <section aria-labelledby="lien-he-co-so" className="flex flex-col gap-5 md:gap-6">
      <div className="flex flex-col gap-3">
        <RevealLine />
        <h2 id="lien-he-co-so" className="text-2xl font-bold tracking-tight md:text-3xl">
          Các cơ sở
        </h2>
        <p className="text-muted-foreground">
          Mỗi cơ sở có bản đồ riêng. Chọn nơi gần chỗ bạn cần đến.
        </p>
      </div>
      <ul className="flex flex-col gap-4 md:gap-6">
        {branches.map((branch, index) => (
          <Reveal key={branch.slug} as="li" from="left" delay={index * 120}>
            <Card className="gap-0 overflow-hidden py-0 shadow-none md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="aspect-[16/9] md:aspect-auto md:min-h-72">
                {branch.location ? (
                  <GoogleMapEmbed
                    lat={branch.location.lat}
                    lng={branch.location.lng}
                    title={`Bản đồ cơ sở ${branch.name}`}
                    className="h-full min-h-full"
                  />
                ) : (
                  <ImagePlaceholder label="Bản đồ" className="h-full" />
                )}
              </div>
              <div className="flex flex-col gap-3 p-4 md:justify-center md:gap-4 md:p-8">
                <h3 className="text-lg font-semibold md:text-2xl">Cơ sở {branch.name}</h3>
                <p className="flex gap-1.5 text-sm leading-6 text-muted-foreground md:text-base">
                  <MapPinIcon aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  {branch.address}
                </p>
                <div className="mt-1 flex flex-wrap gap-2 md:mt-2">
                  {branch.mapUrl && (
                    <Button asChild size="sm" variant="outline">
                      <a href={branch.mapUrl} target="_blank" rel="noopener noreferrer">
                        Mở bản đồ
                      </a>
                    </Button>
                  )}
                  {!branch.mapUrl && !branch.location && (
                    <p className="text-sm text-muted-foreground">Bản đồ đang cập nhật.</p>
                  )}
                  <Link href={branch.roomsHref} className={buttonVariants({ size: "sm" })}>
                    Xem phòng ở {branch.name}
                  </Link>
                </div>
              </div>
            </Card>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/** Lời mời đặt phòng ở cuối trang liên hệ. */
export function ContactCta() {
  return (
    <section aria-labelledby="lien-he-moi">
      <Reveal
        from="zoom"
        className="flex flex-col gap-4 rounded-[20px] border border-border bg-card p-6 md:flex-row md:items-center md:justify-between md:gap-8 md:p-10"
      >
        <div className="flex max-w-[620px] flex-col gap-2">
          <h2 id="lien-he-moi" className="text-[22px] font-bold md:text-3xl">
            Muốn đặt phòng luôn?
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Chọn phòng và ngày ở, gửi yêu cầu ngay trên web. Chủ nhà sẽ gọi xác nhận.
          </p>
        </div>
        <Link href={paths.rooms} className={buttonVariants({ size: "lg", className: "md:px-6" })}>
          Xem phòng
        </Link>
      </Reveal>
    </section>
  );
}
