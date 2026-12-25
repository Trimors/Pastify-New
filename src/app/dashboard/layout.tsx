import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/shell/TopBar";
import { Tabs } from "@/components/shell/Tabs";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

const TABS = [
  { href: "/dashboard", label: "Analytics" },
  { href: "/dashboard/realtime", label: "Realtime" },
  { href: "/dashboard/vault", label: "Pastes" },
  { href: "/dashboard/templates", label: "Templates" },
  { href: "/dashboard/earnings", label: "Earnings" },
  { href: "/dashboard/premium", label: "Premium sales" },
  { href: "/dashboard/referrals", label: "Referrals" },
  { href: "/dashboard/api", label: "API" },
  { href: "/dashboard/settings", label: "Settings" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const tabs = user.role === "ADMIN" ? [...TABS, { href: "/admin", label: "Admin" }] : TABS;
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <Tabs items={tabs} exact={["/dashboard"]} />
      <main className="mx-auto w-full max-w-[1190px] flex-1 px-4 pb-20 pt-8 sm:px-8">{children}</main>
      <SiteFooter />
    </div>
  );
}
