"use client";

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { type KeyboardEvent, type TouchEvent, useRef } from "react";

import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { RoomImage } from "@/features/rooms/types/room";

/** Quãng vuốt ngang tối thiểu (px) để chuyển ảnh. */
const SWIPE_DISTANCE = 50;

const CONTROL_CLASS =
  "absolute flex size-11 items-center justify-center rounded-full bg-background text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-12";

type RoomLightboxProps = {
  images: RoomImage[];
  /** Vị trí ảnh đang xem, `null` là đang đóng. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  /** Trả focus về ô ảnh đã bấm sau khi đóng. */
  onCloseAutoFocus: (event: Event) => void;
};

/** Xem ảnh phòng toàn màn hình, đi vòng qua mọi ảnh bằng nút, phím mũi tên hoặc vuốt. */
export function RoomLightbox({
  images,
  index,
  onIndexChange,
  onCloseAutoFocus,
}: RoomLightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const image = index === null ? undefined : images[index];
  const hasMany = images.length > 1;

  function step(offset: number) {
    if (index === null || !hasMany) return;
    onIndexChange((index + offset + images.length) % images.length);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  function handleTouchStart(event: TouchEvent) {
    // Hai ngón là đang phóng to, không tính là vuốt.
    touchStartX.current = event.touches.length === 1 ? (event.touches[0]?.clientX ?? null) : null;
  }

  function handleTouchEnd(event: TouchEvent) {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start === null || end === undefined) return;
    if (Math.abs(end - start) >= SWIPE_DISTANCE) step(end < start ? 1 : -1);
  }

  return (
    <Dialog open={image !== undefined} onOpenChange={(open) => !open && onIndexChange(null)}>
      {image && index !== null && (
        <DialogContent
          aria-describedby={undefined}
          showCloseButton={false}
          onKeyDown={handleKeyDown}
          onCloseAutoFocus={onCloseAutoFocus}
          className="top-0 left-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-foreground p-0 text-background sm:max-w-none"
        >
          <DialogTitle className="sr-only">Ảnh phòng</DialogTitle>
          <p aria-live="polite" className="absolute top-6 left-5 text-sm">
            {index + 1} / {images.length}
          </p>
          <div
            className="absolute inset-x-0 inset-y-18 md:inset-x-18"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <Image
              key={image.url}
              src={image.url}
              alt={image.alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          {image.alt && (
            <p aria-hidden="true" className="absolute inset-x-4 bottom-4 text-center text-sm">
              {image.alt}
            </p>
          )}
          {hasMany && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={() => step(-1)}
                className={`${CONTROL_CLASS} top-1/2 left-3 -translate-y-1/2`}
              >
                <ChevronLeftIcon aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Ảnh sau"
                onClick={() => step(1)}
                className={`${CONTROL_CLASS} top-1/2 right-3 -translate-y-1/2`}
              >
                <ChevronRightIcon aria-hidden="true" />
              </button>
            </>
          )}
          <DialogClose aria-label="Đóng" className={`${CONTROL_CLASS} top-3 right-3`}>
            <XIcon aria-hidden="true" />
          </DialogClose>
        </DialogContent>
      )}
    </Dialog>
  );
}
