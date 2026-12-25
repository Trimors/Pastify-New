import Link from "next/link";
import { featuredRace, leaderboard, raceState } from "@/lib/race";
import { usd } from "@/lib/money";
import { shortDate } from "@/lib/format";
import { Page, PageHeader } from "@/components/shell/PageHeader";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Leaderboard", description: "Pastify creator race: top earners win prizes on top of their earnings." };
export const dynamic = "force-dynamic";

const dollars = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export default async function RacePage() {
  const race = await featuredRace();
  if (!race) {
    return (
      <Page>
        <PageHeader title="Leaderboard" sub="Creator races with prizes on top of your normal earnings." />
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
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
  const [first, second, third] = rows;
  const podium = [second, first, third];

  return (
    <Page>
      <PageHeader title={race.title} sub={race.description || `Prizes go to the top ${race.prizes.length} creators by earnings during the race, on top of what they already earn.`} />

      <div className="card mb-10 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold"><Icon name="shield" className="text-rose" /> How does it work?</p>
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
          <p>Creators are ranked by what they earn between {shortDate(race.startsAt)} and {shortDate(race.endsAt)}: paid views of earning pastes plus their share of Premium sales, minus refunds.</p>
          <p>When the race ends, prizes are added to the winners&apos; Pastify balance and can be cashed out like any other earnings. Fake or bought traffic doesn&apos;t count and disqualifies the account.</p>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
        <span className="pill !px-4 !py-2 !text-sm">{dollars(pool)} prize pool</span>
        <span className={`pill !px-4 !py-2 !text-sm ${state === "live" ? "!border-ok/40 text-ok" : ""}`}>
          {state === "live" ? `Live · ends ${shortDate(race.endsAt)}` : state === "upcoming" ? `Starts ${shortDate(race.startsAt)}` : race.paidAt ? "Finished · prizes paid" : "Finished · prizes being paid"}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="card p-10 text-center text-sm text-muted">{state === "upcoming" ? "The race hasn't started yet." : "No earnings yet. The first creator to earn takes the top spot."}</p>
      ) : (
        <>
          <div className="mx-auto mb-8 grid max-w-3xl grid-cols-3 items-end gap-3">
            {podium.map((r, i) =>
              r ? (
                <div key={r.userId} className={`card flex flex-col items-center gap-2 p-4 text-center ${r.place === 1 ? "card-brand pb-6 pt-7" : ""}`}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${r.place === 1 ? "bg-gradient text-white" : "bg-surface-3"}`}>{r.place}</span>
                  <p className="w-full truncate text-sm font-medium">{r.name}</p>
                  <p className="font-mono text-xs text-muted">{usd(r.earnedMicros)} earned</p>
                  {r.prizeCents > 0 && <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${r.place === 1 ? "bg-bar text-white" : "bg-surface-3"}`}>{dollars(r.prizeCents)}</span>}
                </div>
              ) : (
                <div key={i} />
              ),
            )}
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line"><th className="px-4 py-3 font-medium">Place</th><th className="px-4 font-medium">Creator</th><th className="px-4 text-right font-medium">Earned in race</th><th className="px-4 text-right font-medium">Prize</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.userId} className="border-t border-line first:border-t-0">
                    <td className="px-4 py-3 font-mono text-muted">#{r.place}</td>
                    <td className="px-4">{r.name}</td>
                    <td className="px-4 text-right font-mono">{usd(r.earnedMicros)}</td>
                    <td className="px-4 text-right font-mono">{r.prizeCents > 0 ? dollars(r.prizeCents) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="mt-6 text-xs text-faint">Want to stay off the public list? Turn off “Show me on the leaderboard” in Settings and you&apos;ll appear as Anonymous creator.</p>
    </Page>
  );
}
