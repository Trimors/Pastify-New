"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";

export const NAV = [
  { href: "/", label: "New paste" },
  { href: "/explore", label: "Explore" },
  { href: "/race", label: "Leaderboard" },
  { href: "/earn", label: "Earn" },
];

function active(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

/** Centre links in the top bar. The current page gets a short gradient bar under it. */
export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {NAV.map((n) => {
        const on = active(path, n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative px-3 py-[19px] text-sm transition-colors ${on ? "text-paper" : "text-muted hover:text-paper"}`}>
            {n.label}
            {on && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gradient" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Account button with a small menu, or a phone menu with the nav links. */
export function AccountMenu({ user, admin }: { user: { name: string } | null; admin: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      {user ? (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-sm hover:border-line-strong">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient text-xs font-bold text-white">{user.name[0]?.toUpperCase()}</span>
          <span className="hidden max-w-[120px] truncate sm:inline">{user.name}</span>
          <Icon name="chevron" size={12} className="text-faint" />
        </button>
      ) : (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu" className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted hover:text-paper md:hidden">
          <Icon name="menu" size={16} />
        </button>
      )}
      {open && (
        <div role="menu" className="menu absolute right-0 top-full mt-2 w-56 p-1.5">
          <div className="md:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} role="menuitem" className="menu-item">{n.label}</Link>
            ))}
            <div className="my-1.5 h-px bg-line" />
          </div>
          {user ? (
            <>
              <Link href="/profile" role="menuitem" className="menu-item"><Icon name="user" size={14} /> Profile</Link>
              <Link href="/dashboard" role="menuitem" className="menu-item"><Icon name="chart" size={14} /> Dashboard</Link>
              <Link href="/dashboard/vault" role="menuitem" className="menu-item"><Icon name="list" size={14} /> Your pastes</Link>
              <Link href="/dashboard/settings" role="menuitem" className="menu-item"><Icon name="gear" size={14} /> Settings</Link>
              {admin && <Link href="/admin" role="menuitem" className="menu-item"><Icon name="shield" size={14} /> Admin</Link>}
              <div className="my-1.5 h-px bg-line" />
              <form action="/logout" method="post">
                <button role="menuitem" className="menu-item w-full"><Icon name="logout" size={14} /> Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" role="menuitem" className="menu-item">Log in</Link>
              <Link href="/signup" role="menuitem" className="menu-item">Create account</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
