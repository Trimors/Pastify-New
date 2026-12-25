import Link from "next/link";
import { Mark } from "./Logo";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Product", links: [["New paste", "/"], ["Explore", "/explore"], ["Leaderboard", "/race"], ["Earn & rates", "/earn"]] },
  { title: "Developers", links: [["API docs", "/docs/api"], ["Moving from Paster", "/switch"]] },
  { title: "Legal", links: [["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"], ["Content policy", "/legal/content"], ["Report abuse", "/report"]] },
];

/** Footer: Pastify and its tagline, three link columns, and the Parallel7 byline. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface/40">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-12 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <Link href="/" className="flex items-center gap-2.5">
            <Mark size={22} />
            <span className="font-semibold tracking-tight">Pastify</span>
          </Link>
          <p className="max-w-xs text-sm text-muted">Paste. Share. Earn. Share text and code with one link, and get paid for every unique view.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="space-y-2.5 text-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-faint">{c.title}</p>
            {c.links.map(([l, h]) => (
              <Link key={h} href={h} className="block text-muted hover:text-paper">{l}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <p className="text-xs text-faint">© {new Date().getFullYear()} Parallel7. All rights reserved.</p>
          <div className="flex items-center gap-3 opacity-80">
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-faint">Engineered by</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/parallel7-logo-reversed.svg" alt="Parallel7" width={560} height={100} loading="lazy" className="h-4 w-auto" />
          </div>
        </div>
      </div>
    </footer>
  );
}
