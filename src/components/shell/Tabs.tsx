"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../Icon";

type Item = { href: string; label: string; icon?: string };

function useActive(exact: string[]) {
  const path = usePathname();
  return (href: string) => (exact.includes(href) ? path === href : path === href || path.startsWith(href + "/"));
}

/** Section links: a sidebar on large screens, a scrolling tab row on small ones. */
export function SectionNav({ title, items, exact = [] }: { title: string; items: Item[]; exact?: string[] }) {
  const active = useActive(exact);
  return (
    <>
      <nav aria-label={title} className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 lg:hidden">
        {items.map((t) => (
          <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined} className={`relative shrink-0 px-3 py-3 text-sm ${active(t.href) ? "font-medium text-paper" : "text-muted"}`}>
            {t.label}
            {active(t.href) && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-gradient" />}
          </Link>
        ))}
      </nav>
      <aside className="hidden lg:block">
        <nav aria-label={title} className="sticky top-[84px] space-y-0.5">
          <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-faint">{title}</p>
          {items.map((t) => {
            const on = active(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${on ? "bg-surface-2 font-medium text-paper" : "text-muted hover:bg-surface hover:text-paper"}`}>
                {t.icon && <Icon name={t.icon} size={15} className={on ? "text-rose" : ""} />}
                {t.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
