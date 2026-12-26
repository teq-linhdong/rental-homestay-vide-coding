import { describe, expect, it } from "vitest";

import { imageConfig } from "@/config/images";

describe("imageConfig", () => {
  it("không cho phép ảnh ngoài khi chưa đặt địa chỉ kho ảnh", () => {
    expect(imageConfig(undefined)).toEqual({});
    expect(imageConfig("")).toEqual({});
  });

  it("chỉ cho phép ảnh dưới địa chỉ kho ảnh, kể cả khi có dấu gạch chéo cuối", () => {
    expect(imageConfig("https://pub-abc.r2.dev/")).toEqual({
      remotePatterns: [new URL("https://pub-abc.r2.dev/**")],
    });
    expect(imageConfig("https://anh.example.com/phong")).toEqual({
      remotePatterns: [new URL("https://anh.example.com/phong/**")],
    });
  });

  it("tải thẳng ảnh từ kho chạy trên máy", () => {
    expect(imageConfig("http://localhost:9000/happy-home-images")).toEqual({ unoptimized: true });
  });
});
