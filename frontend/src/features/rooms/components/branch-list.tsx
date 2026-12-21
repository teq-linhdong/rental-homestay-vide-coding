import { MapPinIcon } from "lucide-react";
import Link from "next/link";

import { LazyLocationMap } from "@/components/maps/lazy-location-map";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { paths } from "@/config/paths";
import { getBranches } from "@/features/rooms/api/get-rooms";
import { toRoomListQuery } from "@/features/rooms/utils/room-search";

/** Khối "Các cơ sở" ở trang chủ: địa chỉ, bản đồ và liên kết sang phòng của từng cơ sở. */
export async function BranchList({ headingId }: { headingId: string }) {
  const branches = await getBranches();
  const markers = branches.flatMap(({ slug, name, address, location }) =>
    location ? [{ id: slug, name: `Cơ sở ${name}`, address, ...location }] : [],
  );

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5 md:gap-6">
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-2xl font-bold tracking-tight md:text-3xl">
          Các cơ sở
        </h2>
        <p className="text-muted-foreground">
          {branches.length} cơ sở, mỗi nơi nhiều phòng. Chọn nơi gần chỗ bạn cần đến.
        </p>
      </div>
      {markers.length > 0 && (
        <LazyLocationMap
          markers={markers}
          label="Bản đồ các cơ sở"
          className="aspect-[4/3] md:aspect-[21/9]"
        />
      )}
      <ul className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
        {branches.map((branch) => (
          <li key={branch.slug}>
            <Card className="h-full gap-0 overflow-hidden py-0 shadow-none">
              <ImagePlaceholder label="Ảnh cơ sở" className="aspect-[16/9]" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <h3 className="text-lg font-semibold">Cơ sở {branch.name}</h3>
                <p className="flex gap-1.5 text-sm text-muted-foreground">
                  <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {branch.address}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`${paths.rooms}?${toRoomListQuery({ branch: branch.slug })}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    Xem phòng ở {branch.name}
                  </Link>
                  {branch.mapUrl && (
                    <Button asChild size="sm" variant="outline">
                      <a href={branch.mapUrl} target="_blank" rel="noopener noreferrer">
                        Mở bản đồ
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
