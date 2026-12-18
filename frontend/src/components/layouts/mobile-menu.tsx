"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { NavLinks } from "@/components/layouts/nav-links";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import type { NavItem } from "@/config/site";

export function MobileMenu({ items }: { items: NavItem[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const handleClose = () => setIsOpen(false);

  // Esc đóng menu và trả focus về nút mở, dù focus đang ở đâu trong trang.
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div className="md:hidden">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label="Menu"
        onClick={() => setIsOpen((open) => !open)}
        className="flex size-11 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {isOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <nav
        id={panelId}
        aria-label="Menu điện thoại"
        hidden={!isOpen}
        className="absolute inset-x-0 top-full border-b border-border bg-card px-4 pb-6 shadow-lg"
      >
        <NavLinks
          items={items}
          onNavigate={handleClose}
          className="flex flex-col"
          linkClassName="flex min-h-12 items-center border-b border-border text-base"
        />
        <Button asChild size="lg" className="mt-4 w-full">
          <Link href={paths.rooms} onClick={handleClose}>
            Đặt phòng
          </Link>
        </Button>
      </nav>
    </div>
  );
}
