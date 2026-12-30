import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GoogleMapEmbed } from "./google-map-embed";

const address = "12 Nghi Tàm, Tây Hồ, Hà Nội & ngõ #2";

function mapQuery() {
  return new URL(screen.getByTitle("Bản đồ").getAttribute("src") ?? "").searchParams.get("q");
}

describe("GoogleMapEmbed", () => {
  it("có toạ độ thì ghim theo toạ độ", () => {
    render(
      <GoogleMapEmbed location={{ lat: 21.05, lng: 105.82 }} address={address} title="Bản đồ" />,
    );

    expect(mapQuery()).toBe("21.05,105.82");
  });

  it("chưa có toạ độ thì tìm theo địa chỉ, giữ nguyên ký tự đặc biệt", () => {
    render(<GoogleMapEmbed location={null} address={address} title="Bản đồ" />);

    expect(mapQuery()).toBe(address);
  });
});
