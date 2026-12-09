"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav, site } from "@/lib/site";
import { VisionToggle } from "@/components/vision/VisionToggle";

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className="container-page flex h-14 items-center justify-between">
        <Link href="/" className="font-mono text-sm tracking-tight lowercase">
          {site.name}
        </Link>
        <nav aria-label="Primary">
          <ul className="flex items-center gap-4 sm:gap-6">
            {nav.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`text-sm transition-colors duration-150 ${
                      active ? "text-text" : "text-muted hover:text-text"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <VisionToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
