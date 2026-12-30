import { cn } from "@/utils/cn";

const EMBED_ZOOM = 15;

/**
 * Bản đồ Google nhúng bằng iframe, ghim một địa điểm theo toạ độ; chưa có toạ độ thì để Google tìm
 * theo địa chỉ. Không cần API key; muốn nhiều ghim trên một bản đồ thì phải dùng Maps JavaScript API.
 */
export function GoogleMapEmbed({
  location,
  address,
  title,
  className,
}: {
  location: { lat: number; lng: number } | null;
  address: string;
  title: string;
  className?: string;
}) {
  const query = location ? `${location.lat},${location.lng}` : encodeURIComponent(address);
  const src = `https://www.google.com/maps?q=${query}&z=${EMBED_ZOOM}&output=embed`;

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
