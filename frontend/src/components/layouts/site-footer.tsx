import Link from "next/link";

import { site } from "@/config/site";

const pending = "Đang cập nhật";

export function SiteFooter() {
  const { address, phone } = site.contact;

  return (
    <footer className="mt-auto bg-primary-deep text-primary-deep-foreground">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-3 md:px-6 md:py-12">
        <div className="flex flex-col gap-2">
          <p className="text-lg font-bold">{site.name}</p>
          <p>Địa chỉ: {address ?? pending}</p>
          <p>
            Điện thoại:{" "}
            {phone ? (
              <a href={`tel:${phone}`} className="underline">
                {phone}
              </a>
            ) : (
              pending
            )}
          </p>
        </div>
        {site.footerNav.map((group) => (
          <nav key={group.title} aria-label={group.title} className="flex flex-col gap-2">
            <p className="font-semibold">{group.title}</p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center rounded-md underline focus-visible:ring-2 focus-visible:ring-background focus-visible:outline-none md:min-h-8"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
