import Link from "next/link";

const LINKS: [string, string][] = [
  ["Explore", "/explore"],
  ["Earn", "/earn"],
  ["Premium", "/premium"],
  ["Leaderboard", "/race"],
  ["API", "/docs/api"],
  ["Terms", "/legal/terms"],
  ["Privacy", "/legal/privacy"],
  ["Content policy", "/legal/content"],
  ["Report abuse", "/report"],
];

/** Slim footer: links on the left, the Trimors Technologies byline on the right. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1190px] flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-8">
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
          {LINKS.map(([l, h]) => (
            <Link key={h} href={h} className="hover:text-paper">{l}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-faint">Engineered by</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/trimors-technologies-light.webp" alt="Trimors Technologies" width={2000} height={614} loading="lazy" className="h-8 w-auto opacity-80" />
        </div>
      </div>
    </footer>
  );
}
