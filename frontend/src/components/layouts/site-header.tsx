import Link from "next/link";

import { MobileMenu } from "@/components/layouts/mobile-menu";
import { NavLinks } from "@/components/layouts/nav-links";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { site } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card">
      <div className="mx-auto flex h-15 max-w-[1200px] items-center gap-8 px-4 md:h-18 md:px-6">
        <Link
          href={paths.home}
          className="flex flex-1 items-center gap-2.5 rounded-md text-lg font-bold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:flex-none md:text-xl"
        >
          {/* Chỗ cho logo; logo thật chưa có (docs/design.md mục 12). */}
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-lg bg-secondary text-sm font-bold text-secondary-foreground"
          >
            HH
          </span>
          {site.name}
        </Link>
        <nav aria-label="Chính" className="hidden flex-1 md:block">
          <NavLinks items={site.mainNav} className="flex gap-7" />
        </nav>
        <Button asChild className="hidden md:inline-flex">
          <Link href={paths.rooms}>Đặt phòng</Link>
        </Button>
        <MobileMenu items={site.mainNav} />
      </div>
    </header>
  );
}
