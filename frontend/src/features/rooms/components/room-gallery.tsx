"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { RoomLightbox } from "@/features/rooms/components/room-lightbox";
import type { RoomImage } from "@/features/rooms/types/room";

const TILE_COUNT = 5;

/**
 * Thư viện ảnh: lưới một ảnh lớn và bốn ảnh nhỏ trên máy tính, vuốt ngang trên điện thoại.
 * Có hơn năm ảnh thì ô cuối phủ số ảnh còn lại; bấm ô nào thì xem toàn màn hình từ ảnh đó.
 */
export function RoomGallery({ images }: { images: RoomImage[] }) {
  const slots = images.length > 0 ? images : Array.from({ length: TILE_COUNT }, () => null);
  const hiddenCount = Math.max(images.length - TILE_COUNT, 0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <section aria-label="Ảnh phòng">
      <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:grid-rows-2 md:overflow-hidden md:rounded-xl md:px-0">
        {slots.slice(0, TILE_COUNT).map((image, index) => (
          <li
            key={image?.url ?? index}
            className={`relative aspect-[4/3] w-[85%] shrink-0 snap-center overflow-hidden rounded-xl md:aspect-auto md:min-h-36 md:w-auto md:rounded-none ${index === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
          >
            {image ? (
              <>
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 768px) 50vw, 85vw"
                  className="object-cover"
                  priority={index === 0}
                />
                <button
                  type="button"
                  aria-label={
                    index === TILE_COUNT - 1 && hiddenCount > 0
                      ? `Xem ảnh ${index + 1}, còn ${hiddenCount} ảnh khác`
                      : `Xem ảnh ${index + 1}`
                  }
                  onClick={(event) => {
                    openerRef.current = event.currentTarget;
                    setOpenIndex(index);
                  }}
                  className="absolute inset-0 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  {index === TILE_COUNT - 1 && hiddenCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="flex size-full items-center justify-center bg-foreground/60 text-3xl font-bold text-background"
                    >
                      +{hiddenCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <ImagePlaceholder
                label={index === 0 ? "Ảnh chính" : `Ảnh ${index + 1}`}
                className="size-full"
              />
            )}
          </li>
        ))}
      </ul>
      <RoomLightbox
        images={images}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          openerRef.current?.focus();
        }}
      />
    </section>
  );
}
