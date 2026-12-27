import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/shell/TopBar";
import { SectionNav } from "@/components/shell/Tabs";
import { mailReady } from "@/lib/mail";
import { SimpleForm } from "@/components/SimpleForm";
import { resendVerification } from "./settings/actions";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

const ITEMS = [
  { href: "/dashboard", label: "Analytics", icon: "chart" },
  { href: "/dashboard/realtime", label: "Realtime", icon: "activity" },
  { href: "/dashboard/vault", label: "Pastes", icon: "list" },
  { href: "/dashboard/templates", label: "Templates", icon: "template" },
  { href: "/dashboard/earnings", label: "Earnings", icon: "dollar" },
  { href: "/dashboard/referrals", label: "Referrals", icon: "share" },
  { href: "/dashboard/api", label: "API", icon: "key" },
  { href: "/dashboard/settings", label: "Settings", icon: "gear" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items = user.role === "ADMIN" ? [...ITEMS, { href: "/admin", label: "Admin", icon: "shield" }] : ITEMS;
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <div className="mx-auto grid w-full max-w-[1320px] flex-1 gap-8 px-4 pb-20 pt-6 sm:px-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:pt-8">
        <SectionNav title="Dashboard" items={items} exact={["/dashboard"]} />
        <main className="min-w-0">
          {mailReady() && !user.emailVerifiedAt && (
            <div className="card mb-6 p-4">
              <p className="mb-3 text-sm"><span className="font-semibold">Confirm your email.</span> <span className="text-muted">Open the link we sent to {user.email}. You need this before you can cash out.</span></p>
              <SimpleForm action={resendVerification} submit="Send link again" className="flex flex-wrap items-center gap-3">{null}</SimpleForm>
            </div>
          )}
          {children}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
