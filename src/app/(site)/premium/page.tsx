import Link from "next/link";
import { getUser } from "@/lib/auth";
import { isPremium, paddleReady, PLANS, SHARE } from "@/lib/premium";
import { shortDate } from "@/lib/format";
import { PremiumCheckout } from "@/components/PremiumCheckout";
import { Icon } from "@/components/Icon";
import { startCheckout } from "./actions";

export const metadata = { title: "Premium", description: "Read every paste on Pastify without ads." };

type SP = Promise<{ via?: string; ref?: string }>;

export default async function PremiumPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const via = sp.via && /^paste:[A-Za-z0-9_-]{3,32}$/.test(sp.via) ? sp.via : null;
  const ref = sp.ref && /^[a-z0-9]{3,32}$/.test(sp.ref) ? sp.ref : null;
  const user = await getUser();
  const active = isPremium(user);
  const qs = new URLSearchParams({ ...(via ? { via } : {}), ...(ref ? { ref } : {}) }).toString();
  const nextUrl = `/premium${qs ? `?${qs}` : ""}`;

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 pb-20 pt-12 sm:px-8 sm:pt-16">
      <div className="flex flex-col items-center text-center">
        <Icon name="diamond" size={30} className="text-rose" />
        <p className="eyebrow mt-4">Pastify Premium</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{active ? "You have Premium" : "Choose your plan"}</h1>
        <p className="mt-2 text-sm text-muted">{active ? `Active until ${shortDate(user!.premiumUntil!)}.` : "Read every paste without ads. Cancel anytime from Settings."}</p>
      </div>

      <div className="card mt-10 grid gap-8 p-6 sm:p-8 md:grid-cols-[1.35fr_1fr]">
        <div>
          {active ? (
            <div className="space-y-3">
              <p className="text-sm text-muted">Manage your plan, payment details or cancel from Settings. You keep Premium until the end of the period you paid for.</p>
              <Link href="/dashboard/settings#premium" className="btn btn-secondary btn-sm">Manage Premium</Link>
            </div>
          ) : (
            <PremiumCheckout
              plans={PLANS.map(({ id, label, perMonth, billed, every }) => ({ id, label, perMonth, billed, every }))}
              start={startCheckout}
              via={via}
              refCode={ref}
              loggedIn={!!user}
              enabled={paddleReady()}
              nextUrl={nextUrl}
            />
          )}
        </div>
        <div>
          <p className="font-medium">Premium benefits</p>
          <ul className="mt-4 space-y-3 text-sm">
            {[
              ["No ads", "No ad slots beside pastes, anywhere on Pastify."],
              ["Cleaner pages", "Just the paste and nothing else."],
              ["Premium badge", "Shown in the top bar while you browse."],
              ["Supports creators", `Creators get ${SHARE.basePct}–${SHARE.boostedPct}% of your plan's price.`],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-rose/60 text-rose"><Icon name="check" size={10} /></span>
                <span>
                  <span className="block">{t}</span>
                  <span className="block text-xs text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-faint">Have a gift code? Redeem it on your <Link href="/profile" className="text-rose hover:underline">Profile</Link>.</p>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-faint">
        Payments are handled by Paddle, our reseller, who also handles tax and receipts. Plans renew automatically at the price shown until you cancel. See the{" "}
        <Link href="/legal/terms" className="text-rose hover:underline">Terms</Link>.
      </p>
    </div>
  );
}
