"use client";

import dynamic from "next/dynamic";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";

/** Bản đồ tải ở trình duyệt, tách khỏi bundle ban đầu. */
export const LazyLocationMap = dynamic(
  () => import("@/components/maps/location-map").then((module) => module.LocationMap),
  {
    ssr: false,
    loading: () => (
      <ImagePlaceholder label="Bản đồ" className="aspect-[4/3] rounded-xl md:aspect-[21/9]" />
    ),
  },
);
