"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

type Plan = { id: string; label: string; perMonth: number; billed: number; every: string };
type Start = (plan: string, via: string | null, ref: string | null) => Promise<{ error?: string; priceId?: string; email?: string; customData?: Record<string, string> }>;

declare global {
  interface Window {
    Paddle?: {
      Environment: { set: (e: string) => void };
      Initialize: (o: { token: string; eventCallback?: (e: { name: string }) => void }) => void;
      Checkout: { open: (o: Record<string, unknown>) => void };
    };
  }
}

const TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || "";
const ENV = process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox";

/** Plan picker: choose a row, then Continue opens Paddle's checkout. */
export function PremiumCheckout({ plans, start, via, refCode, loggedIn, enabled, nextUrl }: { plans: Plan[]; start: Start; via: string | null; refCode: string | null; loggedIn: boolean; enabled: boolean; nextUrl: string }) {
  const router = useRouter();
  const [plan, setPlan] = useState(plans[plans.length - 1]?.id ?? "yearly");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const monthly = plans.find((p) => p.every === "month")?.perMonth ?? 0;
  const chosen = plans.find((p) => p.id === plan);

  useEffect(() => {
    if (!enabled || !TOKEN) return;
    if (window.Paddle) return setReady(true);
    const s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.async = true;
    s.onload = () => {
      if (!window.Paddle) return;
      if (ENV === "sandbox") window.Paddle.Environment.set("sandbox");
      window.Paddle.Initialize({
        token: TOKEN,
        eventCallback: (e) => {
          if (e.name === "checkout.completed") {
            setDone(true);
            setTimeout(() => router.refresh(), 4000);
          }
        },
      });
      setReady(true);
    };
    document.head.appendChild(s);
  }, [enabled, router]);

  async function buy() {
    setErr(null);
    if (!loggedIn) return router.push(`/signup?next=${encodeURIComponent(nextUrl)}`);
    setBusy(true);
    const r = await start(plan, via, refCode);
    setBusy(false);
    if (r.error === "login") return router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
    if (r.error) return setErr(r.error);
    if (!window.Paddle) return setErr("Checkout didn't load. Turn off blockers for this page and try again.");
    window.Paddle.Checkout.open({
      items: [{ priceId: r.priceId, quantity: 1 }],
      customer: { email: r.email },
      customData: r.customData,
      settings: { displayMode: "overlay", theme: "dark", allowLogout: false },
    });
  }

  return (
    <div>
      {done && <p className="mb-4 rounded-lg border border-ok/30 bg-ok/10 p-3 text-sm text-ok">Payment received. Premium switches on within a minute.</p>}
      <div role="radiogroup" aria-label="Plan" className="space-y-3">
        {[...plans].reverse().map((p) => {
          const on = plan === p.id;
          const save = monthly && p.perMonth < monthly ? Math.round((1 - p.perMonth / monthly) * 100) : 0;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPlan(p.id)}
              className={`flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3.5 text-left transition-colors ${on ? "border-rose/70 bg-[#2a0f2a]" : "border-line-strong bg-surface-2 hover:border-rose/40"}`}
            >
              <span>
                <span className="flex items-center gap-2">
                  <span className={`font-medium ${on ? "text-rose" : ""}`}>{p.label}</span>
                  {save > 0 && <span className="rounded bg-bar px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Save {save}%</span>}
                </span>
                <span className="block text-xs text-muted">{p.every === "month" ? "Billed monthly" : `$${p.billed.toFixed(2)} billed every ${p.every}`}</span>
              </span>
              <span className="text-right">
                <span className="font-mono text-2xl font-medium">${p.perMonth.toFixed(2)}</span>
                <span className="block text-xs text-muted">/month</span>
              </span>
            </button>
          );
        })}
      </div>
      <button onClick={buy} disabled={busy || !enabled || (loggedIn && !ready)} className="btn btn-primary mt-4 w-full !py-3">
        {!enabled ? "Coming soon" : busy ? "Opening…" : loggedIn ? "Continue" : "Sign up to continue"} {enabled && !busy && <Icon name="arrow" size={14} />}
      </button>
      <p className="mt-3 text-center text-xs text-muted">
        {chosen && (chosen.every === "month" ? `$${chosen.billed.toFixed(2)} billed monthly.` : `$${chosen.billed.toFixed(2)} billed every ${chosen.every}.`)} Renews at the same price until you cancel.
      </p>
      {err && <p className="mt-3 text-center text-sm text-bad">{err}</p>}
    </div>
  );
}
