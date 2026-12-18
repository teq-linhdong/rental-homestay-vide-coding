import { Button } from "@/components/ui/button";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { site } from "@/config/site";

export function HomeLocation() {
  const { address, mapUrl } = site.contact;

  return (
    <section
      aria-labelledby="vi-tri"
      className="flex w-full flex-col gap-4 md:grid md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8"
    >
      <ImagePlaceholder
        label="Ảnh khu vực hoặc bản đồ"
        className="order-2 aspect-[16/10] rounded-xl md:order-none md:aspect-[4/3]"
      />
      {/* Trên điện thoại tiêu đề đứng trên ảnh, nên khối chữ dùng display: contents. */}
      <div className="contents md:flex md:flex-col md:gap-4">
        <h2 id="vi-tri" className="order-1 text-2xl font-bold tracking-tight md:text-3xl">
          Vị trí
        </h2>
        <p className="order-3 text-muted-foreground">{address ?? "Địa chỉ đang cập nhật."}</p>
        {mapUrl && (
          <Button asChild variant="outline" className="order-4 w-full md:w-fit">
            <a href={mapUrl} target="_blank" rel="noopener noreferrer">
              Mở Google Maps
            </a>
          </Button>
        )}
      </div>
    </section>
  );
}
