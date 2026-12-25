import Link from "next/link";
import { featuredRace, leaderboard, raceState } from "@/lib/race";
import { usd } from "@/lib/money";
import { shortDate } from "@/lib/format";
import { Page, PageHeader } from "@/components/shell/PageHeader";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Leaderboard", description: "Pastify creator races: top earners win prizes on top of their earnings." };
export const dynamic = "force-dynamic";

const dollars = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default async function RacePage() {
  const race = await featuredRace();
  if (!race) {
    return (
      <Page>
        <PageHeader title="Leaderboard" sub="Creator races with prizes on top of your normal earnings." />
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong p-12 text-center">
          <span className="icon-tile"><Icon name="trophy" /></span>
          <p className="font-medium">No race running right now</p>
          <p className="max-w-md text-sm text-muted">When a race starts, the creators who earn the most during it win prizes. Keep sharing your pastes so you&apos;re ready.</p>
          <Link href="/earn" className="btn btn-secondary btn-sm mt-2">How earning works</Link>
        </div>
      </Page>
    );
  }

  const state = raceState(race);
  const rows = await leaderboard(race, Math.max(25, race.prizes.length));
  const pool = race.prizes.reduce((a, b) => a + b, 0);
  const top = rows[0]?.earnedMicros ?? 1n;
  const total = race.endsAt.getTime() - race.startsAt.getTime();
  const done = Math.min(100, Math.max(0, ((Date.now() - race.startsAt.getTime()) / total) * 100));

  return (
    <Page>
      <PageHeader title={race.title} sub={race.description || "Earn the most during the race and win a prize on top of your normal earnings."} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="text-sm font-semibold">Standings</p>
            <p className="text-xs text-faint">Top {Math.max(25, race.prizes.length)}</p>
          </div>
          {rows.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted">{state === "upcoming" ? "The race hasn't started yet." : "No earnings yet. The first creator to earn takes the top spot."}</p>
          ) : (
            <ol>
              {rows.map((r) => {
                const pct = Number((r.earnedMicros * 1000n) / (top || 1n)) / 10;
                return (
                  <li key={r.userId} className="flex items-center gap-4 border-t border-line px-5 py-3 first:border-t-0">
                    <span className={`w-7 shrink-0 text-center font-mono text-sm ${r.place <= 3 ? "font-semibold text-rose" : "text-faint"}`}>{r.place}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm">{r.name}</span>
                        <span className="shrink-0 font-mono text-xs text-muted">{usd(r.earnedMicros)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
                        <div className={`h-full rounded-full ${r.place === 1 ? "bg-gradient" : "bg-rose/50"}`} style={{ width: `${Math.max(2, pct)}%` }} />
                      </div>
                    </div>
                    <span className={`w-16 shrink-0 text-right font-mono text-sm ${r.prizeCents ? "" : "text-faint"}`}>{r.prizeCents ? dollars(r.prizeCents) : "—"}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-[84px]">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs text-muted">Prize pool</p>
            <p className="mt-1 font-mono text-3xl">{dollars(pool)}</p>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className={state === "live" ? "flex items-center gap-1.5 text-ok" : "text-muted"}>
                {state === "live" && <span className="h-1.5 w-1.5 rounded-full bg-ok" />}
                {state === "live" ? "Live" : state === "upcoming" ? "Upcoming" : race.paidAt ? "Finished, prizes paid" : "Finished, prizes being paid"}
              </span>
              <span className="text-faint">{shortDate(race.startsAt)} – {shortDate(race.endsAt)}</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
              <div className="h-full rounded-full bg-paper/60" style={{ width: `${done}%` }} />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-sm font-semibold">Prizes</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {race.prizes.map((c, i) => (
                <li key={i} className="flex justify-between">
                  <span className="text-muted">{i + 1}{["st", "nd", "rd"][i] ?? "th"} place</span>
                  <span className="font-mono">{dollars(c)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
            <p className="font-semibold text-paper">Rules</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>Ranked by what you earn from paid views during the race.</li>
              <li>Prizes go straight to your balance when it ends and cash out like normal earnings.</li>
              <li>Fake or bought traffic doesn&apos;t count and disqualifies the account.</li>
              <li>Prefer to stay private? Turn off “Show me on the leaderboard” in Settings.</li>
            </ul>
          </div>
        </aside>
      </div>
    </Page>
  );
}
