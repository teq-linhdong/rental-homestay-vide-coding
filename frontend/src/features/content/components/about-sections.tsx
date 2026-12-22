import { CheckIcon, ChevronDownIcon } from "lucide-react";
import Link from "next/link";

import { Reveal, RevealLine } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";

/** Ảnh lớn phóng chậm, khẩu hiệu hiện lên khi vào trang. */
export function AboutHero() {
  return (
    <section
      aria-labelledby="gt-tieu-de"
      className="relative flex h-[340px] items-center justify-center overflow-hidden text-center md:h-[480px]"
    >
      <ImagePlaceholder
        label="Ảnh lớn của homestay"
        className="animate-kenburns absolute inset-0 items-start justify-end bg-[oklch(0.86_0.04_150)] p-3 md:p-6"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-foreground/45" />
      <div className="animate-rise-in relative max-w-[760px] px-4 text-white md:px-6">
        <h1 id="gt-tieu-de" className="mb-2 text-4xl leading-tight font-bold md:mb-3 md:text-5xl">
          Happy Home
        </h1>
        <p className="text-base md:text-xl">[Khẩu hiệu một câu: homestay ở đâu, hợp với ai]</p>
      </div>
      <ChevronDownIcon
        aria-hidden="true"
        className="animate-bob absolute bottom-3 left-1/2 size-6 -translate-x-1/2 text-white md:bottom-5"
      />
    </section>
  );
}

export function AboutStory() {
  return (
    <section
      aria-labelledby="gt-cau-chuyen"
      className="grid items-center gap-5 md:grid-cols-2 md:gap-16"
    >
      <Reveal from="left">
        <ImagePlaceholder label="Ảnh phòng hoặc chủ nhà" className="aspect-[4/3] rounded-2xl" />
      </Reveal>
      <Reveal from="right" delay={120} className="flex flex-col gap-3 md:gap-4">
        <RevealLine />
        <h2
          id="gt-cau-chuyen"
          className="text-2xl leading-tight font-bold md:text-4xl md:leading-tight"
        >
          [Câu nói tinh thần của Happy Home]
        </h2>
        <p className="leading-7 text-muted-foreground md:text-[17px] md:leading-[1.7]">
          [Câu chuyện: ai làm, bắt đầu từ khi nào, vì sao mở homestay]
        </p>
        <p className="leading-7 text-muted-foreground md:text-[17px] md:leading-[1.7]">
          [Một đoạn nữa về cách chủ nhà đón khách]
        </p>
      </Reveal>
    </section>
  );
}

/** Ba con số hiện thẳng, không chạy đếm. Số cơ sở và số phòng do trang truyền từ dữ liệu. */
export function AboutStats({
  foundedYear,
  branchCount,
  roomCount,
}: {
  foundedYear: string;
  branchCount: number;
  roomCount: number;
}) {
  const stats = [
    { value: foundedYear, label: "Thành lập" },
    { value: String(branchCount), label: "Cơ sở" },
    { value: String(roomCount), label: "Phòng" },
  ];
  return (
    <section aria-label="Happy Home qua các con số">
      <ul className="grid grid-cols-3 gap-2.5 md:gap-6">
        {stats.map((stat, index) => (
          <Reveal
            key={stat.label}
            as="li"
            delay={index * 120}
            className="flex flex-col items-center gap-0.5 rounded-xl border bg-card px-2 py-3.5 text-center md:items-start md:gap-1.5 md:rounded-[14px] md:p-7 md:text-left"
          >
            <span className="text-2xl font-bold text-primary-deep md:text-4xl">{stat.value}</span>
            <span className="text-xs text-muted-foreground md:text-base">{stat.label}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

const values = [
  { title: "Sạch sẽ", text: "[Cách giữ phòng sạch]" },
  { title: "Đủ tiện nghi", text: "[Mỗi phòng có gì]" },
  { title: "Hỗ trợ", text: "[Giờ chủ nhà trả lời]" },
];

export function AboutValues() {
  return (
    <section aria-labelledby="gt-chu-trong" className="flex flex-col gap-4 md:gap-7">
      <Reveal className="flex flex-col gap-2.5 md:gap-3">
        <RevealLine />
        <h2 id="gt-chu-trong" className="text-[22px] font-bold md:text-3xl">
          Điều chúng tôi chú trọng
        </h2>
      </Reveal>
      <ul className="grid gap-3 md:grid-cols-3 md:gap-6">
        {values.map((value, index) => (
          <Reveal
            key={value.title}
            as="li"
            from={index % 2 === 0 ? "left" : "right"}
            delay={index * 120}
            className="flex gap-3.5 rounded-xl border bg-card p-4 md:flex-col md:gap-2.5 md:rounded-[14px] md:p-6"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary-deep md:size-10">
              <CheckIcon aria-hidden="true" className="size-[18px] md:size-5" />
            </span>
            <span className="flex flex-col gap-1">
              <strong className="font-semibold md:text-lg">{value.title}</strong>
              <span className="text-sm leading-6 text-muted-foreground md:text-base">
                {value.text}
              </span>
            </span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/** Lời mời đặt phòng ở cuối trang. */
export function AboutCta() {
  return (
    <section aria-labelledby="gt-moi">
      <Reveal
        from="zoom"
        className="flex flex-col gap-4 rounded-[20px] bg-primary-deep p-6 text-primary-deep-foreground md:flex-row md:items-center md:justify-between md:gap-8 md:p-12"
      >
        <div className="flex max-w-[620px] flex-col gap-2">
          <h2 id="gt-moi" className="text-[22px] font-bold text-white md:text-3xl">
            [Lời mời đặt phòng]
          </h2>
          <p className="leading-relaxed">[Một câu nhắc khách chọn phòng và ngày ở]</p>
        </div>
        <Link
          href={paths.rooms}
          className={buttonVariants({ variant: "default", size: "lg", className: "md:px-6" })}
        >
          Xem phòng
        </Link>
      </Reveal>
    </section>
  );
}
