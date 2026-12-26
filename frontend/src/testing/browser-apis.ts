// jsdom thiếu vài API trình duyệt mà Radix, vaul và lịch cần.
import { vi } from "vitest";

let isDesktopViewport = false;

/** Giả lập màn hình máy tính (min-width: 768px) hoặc điện thoại cho useMediaQuery. */
export function setDesktopViewport(isDesktop: boolean) {
  isDesktopViewport = isDesktop;
}

export function installBrowserApis() {
  // Test chạy trong môi trường node (`@vitest-environment node`) không có API trình duyệt.
  if (typeof window === "undefined") return;

  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes("min-width") ? isDesktopViewport : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  }));

  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.releasePointerCapture = vi.fn();
}
