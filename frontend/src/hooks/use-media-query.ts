import { useSyncExternalStore } from "react";

/**
 * Theo dõi một media query. Trên server và lần render đầu luôn trả false,
 * nên giao diện mặc định là của điện thoại (thiết kế cho điện thoại trước).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
