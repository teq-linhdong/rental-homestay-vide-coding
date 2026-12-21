import { cn } from "@/utils/cn";

const EMBED_ZOOM = 15;

/**
 * Bản đồ Google nhúng bằng iframe, ghim một địa điểm theo toạ độ. Không cần API key; muốn nhiều
 * ghim trên một bản đồ thì phải dùng Maps JavaScript API.
 */
export function GoogleMapEmbed({
  lat,
  lng,
  title,
  className,
}: {
  lat: number;
  lng: number;
  title: string;
  className?: string;
}) {
  const src = `https://www.google.com/maps?q=${lat},${lng}&z=${EMBED_ZOOM}&output=embed`;

  return (
    <iframe
      src={src}
      title={title}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className={cn("block w-full border-0", className)}
    />
  );
}
