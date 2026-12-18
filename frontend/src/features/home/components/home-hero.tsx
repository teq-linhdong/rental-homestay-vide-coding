import type { ReactNode } from "react";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";

/** Ảnh lớn, câu giới thiệu và ô tìm phòng nổi đè lên ảnh. `search` do trang truyền vào. */
export function HomeHero({ search }: { search: ReactNode }) {
  return (
    <section aria-labelledby="gioi-thieu-ngan" className="relative">
      <ImagePlaceholder
        label="Ảnh lớn của homestay"
        className="absolute inset-x-0 top-0 h-72 items-start pt-24 md:h-full md:items-start md:justify-end md:p-6"
      />
      <div className="relative mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-48 md:gap-6 md:px-6 md:pt-44 md:pb-11">
        <div className="max-w-2xl rounded-xl bg-card/95 p-4 shadow-sm md:p-7">
          <h1
            id="gioi-thieu-ngan"
            className="text-2xl leading-tight font-bold tracking-tight text-balance md:text-5xl"
          >
            Homestay ấm cúng cho chuyến đi của bạn
          </h1>
          <p className="mt-2 text-muted-foreground md:text-lg">
            Phòng riêng, đặt trực tiếp với chủ nhà.
          </p>
        </div>
        {search}
      </div>
    </section>
  );
}
