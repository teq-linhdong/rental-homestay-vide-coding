"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";

import { cn } from "@/utils/cn";

import "leaflet/dist/leaflet.css";

export type MapMarker = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
};

const SINGLE_MARKER_ZOOM = 15;
const PIN_SIZE = 32;
// Đầu nhọn của ghim nằm dưới tâm một đoạn bằng nửa đường chéo của hình vuông đã xoay.
const PIN_TIP_OFFSET = Math.round((PIN_SIZE / 2) * Math.SQRT2);

const pinIcon = L.divIcon({
  html: '<span class="block size-8 rotate-45 rounded-full rounded-br-none border-2 border-card bg-primary shadow-md"></span>',
  className: "border-0 bg-transparent",
  iconSize: [PIN_SIZE, PIN_SIZE],
  iconAnchor: [PIN_SIZE / 2, PIN_SIZE / 2 + PIN_TIP_OFFSET],
  popupAnchor: [0, -(PIN_SIZE / 2 + PIN_TIP_OFFSET)],
});

function createPopup(marker: MapMarker) {
  // Dựng bằng DOM để tên và địa chỉ không bị hiểu là HTML.
  const content = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = marker.name;
  const address = document.createElement("p");
  address.textContent = marker.address;
  address.className = "mt-1 mb-0";
  content.append(name, address);
  return content;
}

/** Bản đồ OpenStreetMap có một ghim cho mỗi điểm. Chỉ chạy ở trình duyệt (Leaflet cần `window`). */
export function LocationMap({
  markers,
  label,
  className,
}: {
  markers: MapMarker[];
  label: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Leaflet là hệ thống ngoài React: dựng bản đồ khi gắn và gỡ khi huỷ.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || markers.length === 0) return;

    const map = L.map(container, {
      // Cuộn trang không bị bản đồ chặn: tắt zoom bằng con lăn, và kéo bằng một ngón trên điện thoại.
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    for (const marker of markers) {
      L.marker([marker.lat, marker.lng], { icon: pinIcon, title: marker.name })
        .bindPopup(createPopup(marker))
        .addTo(map);
    }

    const [first] = markers;
    if (markers.length === 1 && first) {
      map.setView([first.lat, first.lng], SINGLE_MARKER_ZOOM);
    } else {
      map.fitBounds(
        markers.map((marker) => [marker.lat, marker.lng] as [number, number]),
        { padding: [48, 48] },
      );
    }

    return () => {
      map.remove();
    };
  }, [markers]);

  // `isolate` giữ các lớp z-index của Leaflet (tới 1000) không đè lên thanh điều hướng.
  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={label}
      className={cn("isolate overflow-hidden rounded-xl border border-border", className)}
    />
  );
}
