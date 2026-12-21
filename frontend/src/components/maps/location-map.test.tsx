import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LocationMap } from "@/components/maps/location-map";

const markers = [
  { id: "ho-tay", name: "Cơ sở Hồ Tây", address: "Tây Hồ, Hà Nội", lat: 21.0583, lng: 105.82 },
  {
    id: "hoan-kiem",
    name: "Cơ sở Hoàn Kiếm",
    address: "Hoàn Kiếm, Hà Nội",
    lat: 21.0285,
    lng: 105.8522,
  },
];

describe("LocationMap", () => {
  it("đặt một ghim cho mỗi điểm và gắn nhãn cho vùng bản đồ", () => {
    render(<LocationMap markers={markers} label="Bản đồ các cơ sở" />);

    expect(screen.getByRole("region", { name: "Bản đồ các cơ sở" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cơ sở Hồ Tây" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cơ sở Hoàn Kiếm" })).toBeInTheDocument();
  });

  it("vẫn dựng được khi chỉ có một điểm", () => {
    render(<LocationMap markers={markers.slice(0, 1)} label="Bản đồ cơ sở" />);

    expect(screen.getAllByRole("button", { name: /Cơ sở/ })).toHaveLength(1);
  });

  it("không có ghim nào thì không dựng bản đồ", () => {
    render(<LocationMap markers={[]} label="Bản đồ trống" />);

    expect(screen.queryByRole("button", { name: /Cơ sở/ })).not.toBeInTheDocument();
  });
});
