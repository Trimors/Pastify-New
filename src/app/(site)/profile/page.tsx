import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isPremium } from "@/lib/premium";
import { balanceOf } from "@/lib/views";
import { usd } from "@/lib/money";
import { shortDate } from "@/lib/format";
import { Page, PageHeader } from "@/components/shell/PageHeader";
import { Icon } from "@/components/Icon";
import { SimpleForm } from "@/components/SimpleForm";
import { redeemAction } from "./actions";

export const metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

function Row({ icon, title, desc, href, cta = "Manage" }: { icon: string; title: string; desc: React.ReactNode; href: string; cta?: string }) {
  return (
    <div className="card flex items-center gap-4 p-4 sm:p-5">
      <span className="icon-tile"><Icon name={icon} /></span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <p className="truncate text-sm text-muted">{desc}</p>
      </div>
      <Link href={href} className="btn btn-secondary btn-sm">{cta}</Link>
    </div>
  );
}

export default async function ProfilePage() {
  const user = await requireUser();
  const [balance] = await Promise.all([balanceOf(user.id)]);
  const premium = isPremium(user);
  return (
    <Page>
      <PageHeader title="Profile" sub={<>@{user.username} · <span className="font-mono text-xs">Account ID: {user.id}</span></>} actions={<Link href={`/u/${user.username}`} className="btn btn-ghost btn-sm">Public profile</Link>} />
      <p className="mb-5 text-sm text-muted">Your account</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          <Row icon="chart" title="Analytics" desc="Views, paid views, earnings, countries and sources." href="/dashboard" cta="Open" />
          <Row icon="activity" title="Realtime" desc="Who's reading your pastes right now." href="/dashboard/realtime" cta="Open" />
          <Row icon="list" title="Your pastes" desc="Search, edit, delete and see stats for every paste." href="/dashboard/vault" cta="Open" />
          <Row icon="dollar" title="Monetization" desc={<>Balance <span className="font-mono text-paper">{usd(balance)}</span> · earnings and cashouts.</>} href="/dashboard/earnings" />
          <Row icon="diamond" title="Premium sales" desc="Your 50–70% share of Premium bought from your pastes." href="/dashboard/premium" cta="Open" />
          <Row icon="share" title="Referral code" desc={<>Earn 5% of referred creators · <span className="font-mono text-paper">{user.referralCode}</span></>} href="/dashboard/referrals" />
          <Row icon="template" title="Templates" desc="Reusable paste bodies for posts you write often." href="/dashboard/templates" />
          <Row icon="fingerprint" title="Security" desc={`Password, two-factor sign-in${user.totpEnabled ? " (on)" : ""} and active sessions.`} href="/dashboard/settings" />
          <Row icon="key" title="API access" desc="Keys for creating pastes from your own tools." href="/dashboard/api" />
          <Row icon="trophy" title="Leaderboard" desc="Creator races with prizes on top of your earnings." href="/race" cta="View" />
          <div className="card flex items-center gap-4 p-4 sm:p-5">
            <span className="icon-tile"><Icon name="logout" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">Sign out</p>
              <p className="text-sm text-muted">Sign out of your account on this device.</p>
            </div>
            <form action="/logout" method="post"><button className="btn btn-secondary btn-sm">Sign out</button></form>
          </div>
        </div>

        <aside className="card h-fit overflow-hidden">
          <div className="flex flex-col items-center gap-2 border-b border-line px-5 py-8 text-center">
            <Icon name="diamond" size={30} className="text-rose" />
            <p className="eyebrow mt-2">Pastify Premium</p>
            <p className="font-medium">{premium ? "Active" : "Inactive"}</p>
            {premium && user.premiumUntil && <p className="text-xs text-muted">Until {shortDate(user.premiumUntil)}</p>}
          </div>
          <div className="space-y-4 p-5">
            <Link href={premium ? "/dashboard/settings#premium" : "/premium"} className="btn btn-secondary btn-sm w-full">
              {premium ? "Manage Premium" : "View plans →"}
            </Link>
            <div>
              <p className="label">Redeem code</p>
              <SimpleForm action={redeemAction} submit="Redeem" className="space-y-2">
                <input name="code" required autoComplete="off" placeholder="PSTF-XXXX-XXXX" className="input font-mono text-sm uppercase" />
              </SimpleForm>
            </div>
          </div>
        </aside>
      </div>
    </Page>
  );
}
