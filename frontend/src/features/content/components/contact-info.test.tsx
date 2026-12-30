import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ContactBranches } from "./contact-info";

const branch = {
  slug: "ho-tay",
  name: "Hồ Tây",
  address: "12 Nghi Tàm",
  mapUrl: null,
  location: { lat: 21.05, lng: 105.82 },
  roomsHref: "/phong?co-so=ho-tay",
};

describe("ContactBranches", () => {
  it("chưa có toạ độ vẫn hiện bản đồ tìm theo địa chỉ", () => {
    render(<ContactBranches branches={[{ ...branch, location: null }]} />);

    expect(screen.getByTitle("Bản đồ cơ sở Hồ Tây")).toHaveAttribute(
      "src",
      expect.stringContaining(encodeURIComponent(branch.address)),
    );
    expect(screen.queryByRole("link", { name: "Mở bản đồ" })).not.toBeInTheDocument();
  });

  it("có link thì hiện nút mở bản đồ", () => {
    const mapUrl = "https://maps.google.com/?q=21.05,105.82";
    render(<ContactBranches branches={[{ ...branch, mapUrl }]} />);

    expect(screen.getByRole("link", { name: "Mở bản đồ" })).toHaveAttribute("href", mapUrl);
  });
});
