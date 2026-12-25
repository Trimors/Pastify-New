import { requireAdmin } from "@/lib/auth";
import { TopBar } from "@/components/shell/TopBar";
import { SectionNav } from "@/components/shell/Tabs";

export const dynamic = "force-dynamic";

const ITEMS = [
  { href: "/admin", label: "Queue", icon: "list" },
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/content", label: "Content", icon: "folder" },
  { href: "/admin/races", label: "Races", icon: "trophy" },
  { href: "/dashboard", label: "Back to dashboard", icon: "arrow" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <div className="mx-auto grid w-full max-w-[1320px] flex-1 gap-8 px-4 pb-20 pt-6 sm:px-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:pt-8">
        <SectionNav title="Admin" items={ITEMS} exact={["/admin", "/dashboard"]} />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
