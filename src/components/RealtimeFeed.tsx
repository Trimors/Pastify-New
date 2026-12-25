"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type Ev = { id: string; at: string; paste: { title: string; slug: string } | null; country: string; device: string; browser: string; source: string; referrer: string | null; paid: boolean; earned: number };
type Data = { counts: { last5: number; lastHour: number; last24: number; paid24: number; earned24: number }; events: Ev[] };

const names = typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
function country(c: string) {
  if (!/^[A-Z]{2}$/.test(c) || c === "XX") return { flag: "🌐", name: "Unknown" };
  let name = c;
  try {
    name = names?.of(c) ?? c;
  } catch {}
  return { flag: String.fromCodePoint(...[...c].map((x) => 0x1f1e6 + x.charCodeAt(0) - 65)), name };
}
function ago(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}

/** Live list of the creator's visitors from the last 24 hours. Refreshes every 15 seconds while visible. */
export function RealtimeFeed() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/me/realtime", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const j = (await r.json()) as Data;
        if (!stop) {
          setData(j);
          setError(false);
        }
      } catch {
        if (!stop) setError(true);
      }
    };
    load();
    const poll = window.setInterval(load, 15000);
    const clock = window.setInterval(() => tick((t) => t + 1), 5000);
    document.addEventListener("visibilitychange", load);
    return () => {
      stop = true;
      window.clearInterval(poll);
      window.clearInterval(clock);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const c = data?.counts;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["Right now", c ? `${c.last5}` : "–", "last 5 minutes"],
          ["Last hour", c ? `${c.lastHour}` : "–", "views"],
          ["Last 24 hours", c ? `${c.last24}` : "–", "views"],
          ["Paid views", c ? `${c.paid24}` : "–", "last 24 hours"],
          ["Earned", c ? `$${c.earned24.toFixed(c.earned24 < 1 ? 4 : 2)}` : "–", "last 24 hours"],
        ].map(([k, v, h], i) => (
          <div key={k} className={`card p-4 ${i === 0 ? "card-brand" : ""}`}>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              {i === 0 && <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-ok" /></span>}
              {k}
            </p>
            <p className="mt-1 font-mono text-2xl">{v}</p>
            <p className="text-[11px] text-faint">{h}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-sm font-semibold">Visitors</p>
          <p className="text-xs text-faint">{error ? "Couldn't refresh. Retrying…" : "Updates every 15 seconds"}</p>
        </div>
        {!data ? (
          <p className="p-8 text-center text-sm text-muted">Loading…</p>
        ) : data.events.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <span className="icon-tile"><Icon name="activity" /></span>
            <p className="text-sm text-muted">No visitors in the last 24 hours. Share a paste link and they&apos;ll show up here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="px-4 py-2.5 font-medium">When</th><th className="px-4 font-medium">Paste</th><th className="px-4 font-medium">Country</th><th className="px-4 font-medium">Device</th><th className="px-4 font-medium">From</th><th className="px-4 text-right font-medium">Earned</th></tr></thead>
              <tbody>
                {data.events.map((e) => {
                  const cc = country(e.country);
                  return (
                    <tr key={e.id} className="border-t border-line">
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{ago(e.at)}</td>
                      <td className="max-w-[240px] truncate px-4">{e.paste ? <Link href={`/${e.paste.slug}`} className="hover:text-rose">{e.paste.title}</Link> : <span className="text-faint">Deleted paste</span>}</td>
                      <td className="whitespace-nowrap px-4">{cc.flag} <span className="text-muted">{cc.name}</span></td>
                      <td className="whitespace-nowrap px-4 capitalize text-muted">{e.device} · {e.browser}</td>
                      <td className="max-w-[160px] truncate px-4 font-mono text-xs text-muted">{e.referrer ?? e.source}</td>
                      <td className="px-4 text-right font-mono text-xs">{e.paid ? <span className="text-rose">${e.earned.toFixed(4)}</span> : <span className="text-faint">—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
