import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { setDesktopViewport } from "@/testing/browser-apis";

import { useMediaQuery } from "./use-media-query";

it("trả false trên màn hình điện thoại", () => {
  const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
  expect(result.current).toBe(false);
});

it("trả true khi màn hình khớp media query", () => {
  setDesktopViewport(true);
  const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
  expect(result.current).toBe(true);
});
