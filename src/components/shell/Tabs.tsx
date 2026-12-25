"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Horizontal section tabs under the top bar (dashboard, admin). */
export function Tabs({ items, exact = [] }: { items: { href: string; label: string }[]; exact?: string[] }) {
  const path = usePathname();
  const active = (href: string) => (exact.includes(href) ? path === href : path === href || path.startsWith(href + "/"));
  return (
    <div className="border-b border-line">
      <nav aria-label="Sections" className="mx-auto flex max-w-[1190px] gap-1 overflow-x-auto px-4 sm:px-8">
        {items.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active(t.href) ? "page" : undefined}
            className={`relative shrink-0 px-3 py-3 text-sm transition-colors ${active(t.href) ? "font-medium text-paper" : "text-muted hover:text-paper"}`}
          >
            {t.label}
            {active(t.href) && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-bar" />}
          </Link>
        ))}
      </nav>
    </div>
  );
}
