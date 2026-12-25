import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PERIODS } from "@/lib/stats";
import { SITE_URL } from "@/lib/config";
import { ItemAnalytics } from "@/components/ItemAnalytics";
import { PeriodTabs } from "@/components/PeriodTabs";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Analytics" };

export default async function ItemStatsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ period?: string; metric?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const period = PERIODS.some((p) => p.id === sp.period) ? sp.period! : "28d";
  const paste = await db.paste.findFirst({ where: { id, userId: user.id }, select: { title: true, slug: true } });
  const item = paste ? { ...paste, href: `/${paste.slug}`, edit: `/dashboard/pastes/${id}` } : null;
  if (!item) notFound();
  const base = `/dashboard/stats/${id}`;
  return (
    <div className="space-y-6">
      <PageHeader
        title={item.title}
        sub={
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <Link href={item.href} className="btn btn-secondary btn-xs">Open</Link>
            <Link href={item.edit} className="btn btn-secondary btn-xs">Edit</Link>
            <CopyButton text={`${SITE_URL}${item.href}`} label="Copy link" className="btn btn-secondary btn-xs" />
          </span>
        }
        actions={<PeriodTabs current={period} base={base} extra={{ metric: sp.metric ?? "views" }} />}
      />
      <ItemAnalytics ownerId={user.id} resourceId={id} period={period} metric={sp.metric ?? "views"} base={base} />
    </div>
  );
}
