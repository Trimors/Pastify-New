import { requireAdmin } from "@/lib/auth";
import { TopBar } from "@/components/shell/TopBar";
import { Tabs } from "@/components/shell/Tabs";

export const dynamic = "force-dynamic";

const TABS = [
  { href: "/admin", label: "Queue" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/races", label: "Races" },
  { href: "/admin/codes", label: "Premium codes" },
  { href: "/dashboard", label: "← Dashboard" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <Tabs items={TABS} exact={["/admin", "/dashboard"]} />
      <main className="mx-auto w-full max-w-[1190px] flex-1 px-4 pb-20 pt-8 sm:px-8">{children}</main>
    </div>
  );
}
