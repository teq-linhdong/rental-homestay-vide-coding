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

const pendingText = "Bản đồ đang cập nhật.";

describe("ContactBranches", () => {
  it("có toạ độ nhưng thiếu link thì hiện bản đồ, không báo đang cập nhật", () => {
    render(<ContactBranches branches={[branch]} />);

    expect(screen.getByTitle("Bản đồ cơ sở Hồ Tây")).toBeInTheDocument();
    expect(screen.queryByText(pendingText)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mở bản đồ" })).not.toBeInTheDocument();
  });

  it("thiếu cả toạ độ và link thì báo bản đồ đang cập nhật", () => {
    render(<ContactBranches branches={[{ ...branch, location: null }]} />);

    expect(screen.getByText(pendingText)).toBeInTheDocument();
  });

  it("có link thì hiện nút mở bản đồ, không báo đang cập nhật", () => {
    const mapUrl = "https://maps.google.com/?q=21.05,105.82";
    render(<ContactBranches branches={[{ ...branch, location: null, mapUrl }]} />);

    expect(screen.getByRole("link", { name: "Mở bản đồ" })).toHaveAttribute("href", mapUrl);
    expect(screen.queryByText(pendingText)).not.toBeInTheDocument();
  });
});
