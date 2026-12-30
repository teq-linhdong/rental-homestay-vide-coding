import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RoomFeatureList } from "./room-feature-list";

function iconOf(feature: string) {
  return screen.getByText(feature, { selector: "li" }).querySelector("svg");
}

describe("RoomFeatureList", () => {
  it("tiện nghi đã biết có icon riêng, không phân biệt hoa thường", () => {
    render(<RoomFeatureList features={["Bồn tắm", "Wifi"]} />);

    expect(iconOf("Bồn tắm")).toHaveClass("lucide-bath");
    expect(iconOf("Wifi")).toHaveClass("lucide-wifi");
  });

  it("tiện nghi chưa gán icon thì hiện dấu tích", () => {
    render(<RoomFeatureList features={["Máy pha cà phê"]} />);

    expect(iconOf("Máy pha cà phê")).toHaveClass("lucide-check");
  });
});
