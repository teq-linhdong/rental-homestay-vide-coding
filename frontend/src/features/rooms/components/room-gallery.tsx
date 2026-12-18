import Image from "next/image";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import type { RoomImage } from "@/features/rooms/types/room";

const PLACEHOLDER_COUNT = 5;

/** Thư viện ảnh: lưới một ảnh lớn và bốn ảnh nhỏ trên máy tính, vuốt ngang trên điện thoại. */
export function RoomGallery({ images }: { images: RoomImage[] }) {
  const slots = images.length > 0 ? images : Array.from({ length: PLACEHOLDER_COUNT }, () => null);

  return (
    <section aria-label="Ảnh phòng">
      <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:grid-rows-2 md:overflow-hidden md:rounded-xl md:px-0">
        {slots.slice(0, PLACEHOLDER_COUNT).map((image, index) => (
          <li
            key={image?.url ?? index}
            className={`relative aspect-[4/3] w-[85%] shrink-0 snap-center overflow-hidden rounded-xl md:aspect-auto md:min-h-36 md:w-auto md:rounded-none ${index === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
          >
            {image ? (
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 768px) 50vw, 85vw"
                className="object-cover"
                priority={index === 0}
              />
            ) : (
              <ImagePlaceholder
                label={index === 0 ? "Ảnh chính" : `Ảnh ${index + 1}`}
                className="size-full"
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
