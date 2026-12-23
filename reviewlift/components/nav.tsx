"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/dashboard", "Dashboard"], ["/customers", "Customers"], ["/sign", "QR sign"], ["/replies", "Replies"], ["/settings", "Settings"]];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="-mx-5 flex overflow-x-auto px-3 max-sm:justify-between sm:gap-1">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className="shrink-0 border-b-3 border-transparent px-2 py-3 text-sm font-semibold sm:px-2.5 sm:text-base text-soft hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-ink">
          {label}
        </Link>
      ))}
    </nav>
  );
}
