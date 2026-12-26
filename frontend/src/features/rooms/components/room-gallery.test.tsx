import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { RoomGallery } from "./room-gallery";

const makeImages = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    url: `/anh-${index + 1}.jpg`,
    alt: `Góc ${index + 1}`,
  }));

const tiles = () => screen.queryAllByRole("button", { name: /^Xem ảnh/ });
const lightbox = () => screen.getByRole("dialog", { name: "Ảnh phòng" });
const shown = () => within(lightbox()).getByRole("img").getAttribute("alt");

it("hiện năm ô, ô cuối ghi số ảnh còn lại", () => {
  render(<RoomGallery images={makeImages(8)} />);

  expect(tiles()).toHaveLength(5);
  expect(screen.getByRole("button", { name: "Xem ảnh 5, còn 3 ảnh khác" })).toHaveTextContent("+3");
});

it("không phủ lớp số khi không quá năm ảnh", () => {
  render(<RoomGallery images={makeImages(5)} />);

  expect(screen.getByRole("button", { name: "Xem ảnh 5" })).toHaveTextContent("");
});

it("mở đúng ảnh đã bấm, đi vòng qua mọi ảnh bằng nút và phím mũi tên", async () => {
  const user = userEvent.setup();
  render(<RoomGallery images={makeImages(7)} />);

  await user.click(screen.getByRole("button", { name: "Xem ảnh 5, còn 2 ảnh khác" }));
  expect(shown()).toBe("Góc 5");

  await user.click(screen.getByRole("button", { name: "Ảnh sau" }));
  await user.keyboard("{ArrowRight}");
  expect(shown()).toBe("Góc 7");
  expect(lightbox()).toHaveTextContent("7 / 7");

  await user.keyboard("{ArrowRight}");
  expect(shown()).toBe("Góc 1");
  await user.click(screen.getByRole("button", { name: "Ảnh trước" }));
  expect(shown()).toBe("Góc 7");
});

it("vuốt ngang để chuyển ảnh, bỏ qua vuốt quá ngắn", async () => {
  const user = userEvent.setup();
  render(<RoomGallery images={makeImages(3)} />);
  await user.click(screen.getByRole("button", { name: "Xem ảnh 1" }));

  const swipe = (from: number, to: number) => {
    const area = within(lightbox()).getByRole("img");
    const touch = [{ clientX: from, clientY: 0 }];
    fireEvent.touchStart(area, { touches: touch, changedTouches: touch });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: to, clientY: 0 }] });
  };

  swipe(200, 180);
  expect(shown()).toBe("Góc 1");
  swipe(200, 100);
  expect(shown()).toBe("Góc 2");
  swipe(100, 200);
  expect(shown()).toBe("Góc 1");
});

it("đóng bằng Esc và trả focus về ô đã bấm", async () => {
  const user = userEvent.setup();
  render(<RoomGallery images={makeImages(3)} />);
  const tile = screen.getByRole("button", { name: "Xem ảnh 2" });

  await user.click(tile);
  await user.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(tile).toHaveFocus();
});

it("một ảnh thì không có nút trước sau", async () => {
  const user = userEvent.setup();
  render(<RoomGallery images={makeImages(1)} />);

  await user.click(screen.getByRole("button", { name: "Xem ảnh 1" }));

  expect(screen.queryByRole("button", { name: "Ảnh sau" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Đóng" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("chưa có ảnh thì không có ô nào bấm được", () => {
  render(<RoomGallery images={[]} />);

  expect(tiles()).toHaveLength(0);
});
