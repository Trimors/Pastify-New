import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { balanceOf } from "@/lib/views";
import { usd } from "@/lib/money";
import { compact } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { CopyButton } from "@/components/CopyButton";
import { SITE_URL } from "@/lib/config";

export const metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

const TILES: { icon: string; title: string; desc: string; href: string }[] = [
  { icon: "chart", title: "Analytics", desc: "Views, paid views, earnings, countries and sources.", href: "/dashboard" },
  { icon: "activity", title: "Realtime", desc: "Who's reading your pastes right now.", href: "/dashboard/realtime" },
  { icon: "list", title: "Your pastes", desc: "Search, edit and see stats for each paste.", href: "/dashboard/vault" },
  { icon: "dollar", title: "Earnings & cashouts", desc: "Balance, history and cashout requests.", href: "/dashboard/earnings" },
  { icon: "share", title: "Referrals", desc: "Earn 5% of what creators you invite earn.", href: "/dashboard/referrals" },
  { icon: "template", title: "Templates", desc: "Reusable bodies for posts you write often.", href: "/dashboard/templates" },
  { icon: "trophy", title: "Leaderboard", desc: "Creator races with prizes on top.", href: "/race" },
  { icon: "key", title: "API access", desc: "Create pastes from your own tools.", href: "/dashboard/api" },
  { icon: "fingerprint", title: "Security & settings", desc: "Password, two-factor sign-in, sessions.", href: "/dashboard/settings" },
];

export default async function ProfilePage() {
  const user = await requireUser();
  const [balance, pastes, views] = await Promise.all([
    balanceOf(user.id),
    db.paste.count({ where: { userId: user.id, status: "ACTIVE" } }),
    db.paste.aggregate({ where: { userId: user.id }, _sum: { views: true } }),
  ]);
  const name = user.displayName || user.username;
  const refLink = `${SITE_URL}/r/${user.referralCode}`;

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-10 sm:px-8 sm:pt-12">
      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient text-xl font-bold text-white">{name[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{name}</h1>
          <p className="text-sm text-muted">
            @{user.username} · <Link href={`/u/${user.username}`} className="hover:text-paper">public profile</Link>
          </p>
        </div>
        <dl className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-center sm:w-auto">
          {[
            ["Balance", usd(balance)],
            ["Pastes", compact(pastes)],
            ["Views", compact(views._sum.views ?? 0)],
          ].map(([k, v]) => (
            <div key={k} className="bg-surface-2 px-5 py-2.5">
              <dt className="text-[11px] text-muted">{k}</dt>
              <dd className="font-mono text-base">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((t) => (
          <Link key={t.href} href={t.href} className="group flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-surface-2">
            <span className="flex items-center justify-between">
              <span className="icon-tile"><Icon name={t.icon} /></span>
              <Icon name="arrow" size={14} className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-paper" />
            </span>
            <span>
              <span className="block font-medium">{t.title}</span>
              <span className="block text-sm text-muted">{t.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <Icon name="gift" className="text-rose" />
          <p className="min-w-0 flex-1 text-sm">
            Your invite link <span className="ml-1 font-mono text-muted">{refLink.replace(/^https?:\/\//, "")}</span>
          </p>
          <CopyButton text={refLink} label="Copy" className="btn btn-secondary btn-sm" />
        </div>
        <form action="/logout" method="post" className="flex items-center justify-end rounded-xl border border-line bg-surface p-4">
          <button className="btn btn-ghost btn-sm"><Icon name="logout" size={14} /> Sign out</button>
        </form>
      </div>
    </div>
  );
}
