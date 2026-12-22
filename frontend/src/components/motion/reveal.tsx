"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/utils/cn";

type RevealFrom = "up" | "left" | "right" | "zoom";

/**
 * Hiện dần khi cuộn tới (CSS ở `globals.css`, `[data-reveal]`). Chỉ ẩn phần tử đang nằm dưới màn
 * hình sau khi trang đã chạy JS, nên không có JS hoặc khách giảm chuyển động thì nội dung hiện ngay.
 * `delay` (ms) để các thẻ cùng hàng hiện lệch nhau.
 */
export function Reveal({
  children,
  from = "up",
  delay = 0,
  as: Tag = "div",
  className,
}: {
  children: ReactNode;
  from?: RevealFrom;
  delay?: number;
  as?: "div" | "li" | "article" | "p";
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    el.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.dataset.reveal = "shown";
        observer.disconnect();
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      data-reveal-from={from}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(className)}
    >
      {children}
    </Tag>
  );
}

/** Gạch xanh dưới tiêu đề, vẽ dần khi `Reveal` bao quanh hiện ra. */
export function RevealLine() {
  return (
    <span
      aria-hidden="true"
      className="reveal-line block h-[3px] w-14 origin-left rounded-full bg-primary"
    />
  );
}
