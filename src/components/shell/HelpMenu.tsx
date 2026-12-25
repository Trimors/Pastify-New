"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "../Icon";

const LINKS: { href: string; label: string; icon: string }[] = [
  { href: "/explore", label: "Explore pastes", icon: "compass" },
  { href: "/earn", label: "Earn & rates", icon: "dollar" },
  { href: "/race", label: "Leaderboard", icon: "trophy" },
  { href: "/docs/api", label: "API docs", icon: "code" },
  { href: "/switch", label: "Moving from Paster", icon: "move" },
  { href: "/legal/terms", label: "Legal center", icon: "scale" },
  { href: "/report", label: "Report a problem", icon: "flag" },
];

export const SHORTCUTS: { group: string; items: [string, string][] }[] = [
  { group: "Anywhere", items: [["?", "Show shortcuts"]] },
  { group: "Editor", items: [["Ctrl Enter", "Create or save paste"], ["Tab", "Indent (code)"], ["Ctrl B / I / U", "Bold, italic, underline (rich text)"]] },
  {
    group: "Viewing a paste",
    items: [
      ["E", "Edit"],
      ["C", "Copy content"],
      ["Q", "Copy link"],
      ["R", "Open raw"],
      ["Shift T", "Share to Telegram"],
      ["Shift R", "Share to Reddit"],
      ["Shift X", "Share to X"],
    ],
  },
];

/** Help button: links, keyboard shortcuts and support. Press ? anywhere for shortcuts. */
export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "Escape") {
        setOpen(false);
        setKeys(false);
      }
      if (e.key === "?" && !el.closest("input, textarea, select, [contenteditable=true]")) {
        e.preventDefault();
        setKeys((k) => !k);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Help"
        aria-expanded={open}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong text-muted transition-colors hover:text-paper"
      >
        <Icon name="help" size={15} />
      </button>
      {open && (
        <div className="menu fade-up absolute right-0 top-10 z-50 w-60 p-1.5">
          <button type="button" className="menu-item" onClick={() => { setKeys(true); setOpen(false); }}>
            <Icon name="keyboard" className="text-muted" /> Keyboard shortcuts <kbd className="ml-auto">?</kbd>
          </button>
          <div className="divider my-1" />
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="menu-item">
              <Icon name={l.icon} className="text-muted" /> {l.label}
            </Link>
          ))}
        </div>
      )}
      {keys && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onMouseDown={() => setKeys(false)}>
          <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="menu fade-up w-full max-w-md p-5" onMouseDown={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold">Keyboard shortcuts</p>
              <button type="button" aria-label="Close" onClick={() => setKeys(false)} className="text-muted hover:text-paper">
                <Icon name="x" />
              </button>
            </div>
            <div className="space-y-4">
              {SHORTCUTS.map((g) => (
                <div key={g.group}>
                  <p className="label">{g.group}</p>
                  <ul className="space-y-1.5 text-sm">
                    {g.items.map(([k, d]) => (
                      <li key={k} className="flex items-center justify-between gap-4">
                        <span className="text-muted">{d}</span>
                        <kbd>{k}</kbd>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
