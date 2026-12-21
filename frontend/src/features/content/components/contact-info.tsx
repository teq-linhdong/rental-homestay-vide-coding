import { MapPinIcon, PhoneIcon } from "lucide-react";

import { GoogleMapEmbed } from "@/components/maps/google-map-embed";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";

type ContactBranch = {
  slug: string;
  name: string;
  address: string;
  mapUrl: string | null;
  location: { lat: number; lng: number } | null;
};

/** Số điện thoại chung và địa chỉ, bản đồ từng cơ sở. Thiếu số liệu thì ghi "Đang cập nhật". */
export function ContactInfo({
  phone,
  branches,
}: {
  phone: string | null;
  branches: ContactBranch[];
}) {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="lien-he-dien-thoai" className="flex flex-col gap-2">
        <h2 id="lien-he-dien-thoai" className="text-xl font-bold tracking-tight">
          Điện thoại
        </h2>
        <p className="flex items-center gap-2">
          <PhoneIcon aria-hidden="true" className="size-4 text-primary-deep" />
          {phone ? (
            <a href={`tel:${phone}`} className="font-semibold text-primary-deep underline">
              {phone}
            </a>
          ) : (
            <span className="text-muted-foreground">Đang cập nhật</span>
          )}
        </p>
      </section>
      <section aria-labelledby="lien-he-co-so" className="flex flex-col gap-4">
        <h2 id="lien-he-co-so" className="text-xl font-bold tracking-tight">
          Địa chỉ các cơ sở
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {branches.map((branch) => (
            <li key={branch.slug}>
              <Card className="h-full gap-0 overflow-hidden py-0 shadow-none">
                {branch.location ? (
                  <GoogleMapEmbed
                    lat={branch.location.lat}
                    lng={branch.location.lng}
                    title={`Bản đồ cơ sở ${branch.name}`}
                    className="aspect-[16/9]"
                  />
                ) : (
                  <ImagePlaceholder label="Bản đồ" className="aspect-[16/9]" />
                )}
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <h3 className="text-lg font-semibold">Cơ sở {branch.name}</h3>
                  <p className="flex gap-1.5 text-sm text-muted-foreground">
                    <MapPinIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    {branch.address}
                  </p>
                  {branch.mapUrl ? (
                    <Button asChild size="sm" variant="outline" className="self-start">
                      <a href={branch.mapUrl} target="_blank" rel="noopener noreferrer">
                        Mở bản đồ
                      </a>
                    </Button>
                  ) : (
                    <p className="text-sm text-muted-foreground">Bản đồ đang cập nhật.</p>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
