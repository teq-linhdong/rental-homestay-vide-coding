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
        <p className="text-base md:text-xl">
          Phòng riêng ấm cúng ở Hà Nội, cho những chuyến đi ngắn ngày của bạn
        </p>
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
          Một nơi để dừng lại, nghỉ ngơi và thấy như ở nhà
        </h2>
        <p className="leading-7 text-muted-foreground md:text-[17px] md:leading-[1.7]">
          Happy Home bắt đầu từ mong muốn đơn giản: có một chỗ nghỉ sạch sẽ, đủ đầy, giá rõ ràng mà
          khách đặt trực tiếp được với chủ nhà. Từ những căn phòng đầu tiên ở Hà Nội, chúng tôi mở
          thêm nhiều cơ sở, mỗi nơi mang một nét riêng nhưng cùng một cách chăm chút.
        </p>
        <p className="leading-7 text-muted-foreground md:text-[17px] md:leading-[1.7]">
          Với chúng tôi, mỗi vị khách là một người được đón tiếp tử tế: phòng dọn kỹ trước khi bạn
          đến, thông tin nhận phòng gửi sẵn, và chủ nhà luôn ở đó khi bạn cần giúp đỡ.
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
  {
    title: "Sạch sẽ",
    text: "Phòng được dọn và thay đồ vải sau mỗi lượt khách, kiểm tra lại trước khi đón người tiếp theo.",
  },
  {
    title: "Đủ tiện nghi",
    text: "Giường êm, điều hòa, wifi, phòng tắm riêng và những tiện nghi cần thiết, ghi rõ trên trang từng phòng.",
  },
  {
    title: "Hỗ trợ",
    text: "Chủ nhà trả lời nhanh qua điện thoại và Zalo, trước và trong suốt thời gian bạn ở.",
  },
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
            Sẵn sàng cho chuyến đi tiếp theo?
          </h2>
          <p className="leading-relaxed">
            Chọn cơ sở, chọn ngày và xem phòng còn trống. Đặt trực tiếp với chủ nhà, không qua trung
            gian.
          </p>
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
