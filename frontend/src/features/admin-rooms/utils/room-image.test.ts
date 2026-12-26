import { describe, expect, it } from "vitest";

import { imageFileError, moveItem } from "./room-image";

function file(type: string, size: number): File {
  return new File([new Uint8Array(size)], "anh", { type });
}

describe("imageFileError", () => {
  it("nhận JPG, PNG, WebP không quá 5 MB", () => {
    expect(imageFileError(file("image/jpeg", 5 * 1024 * 1024))).toBeNull();
    expect(imageFileError(file("image/webp", 1))).toBeNull();
  });

  it("từ chối sai loại, file rỗng và file quá lớn", () => {
    expect(imageFileError(file("image/heic", 1))).toContain("JPG");
    expect(imageFileError(file("image/png", 0))).toContain("rỗng");
    expect(imageFileError(file("image/png", 5 * 1024 * 1024 + 1))).toContain("vượt 5 MB");
  });
});

describe("moveItem", () => {
  it("đổi chỗ với ảnh liền kề và giữ nguyên khi ra ngoài danh sách", () => {
    expect(moveItem([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 3, 2]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});
