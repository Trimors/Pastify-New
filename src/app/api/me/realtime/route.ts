import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The signed-in creator's views from the last 24 hours, newest first, for the realtime feed. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = Date.now();
  const since24 = new Date(now - 24 * 3600e3);
  const [events, last5, lastHour, last24, paid24] = await Promise.all([
    db.viewEvent.findMany({
      where: { ownerId: user.id, createdAt: { gte: since24 } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, resourceId: true, country: true, device: true, browser: true, source: true, referrerDomain: true, unlocked: true, earningMicros: true, createdAt: true },
    }),
    db.viewEvent.count({ where: { ownerId: user.id, createdAt: { gte: new Date(now - 5 * 60e3) } } }),
    db.viewEvent.count({ where: { ownerId: user.id, createdAt: { gte: new Date(now - 3600e3) } } }),
    db.viewEvent.count({ where: { ownerId: user.id, createdAt: { gte: since24 } } }),
    db.viewEvent.aggregate({ where: { ownerId: user.id, createdAt: { gte: since24 }, unlocked: true }, _count: { _all: true }, _sum: { earningMicros: true } }),
  ]);
  const pastes = await db.paste.findMany({ where: { id: { in: [...new Set(events.map((e) => e.resourceId))] } }, select: { id: true, title: true, slug: true } });
  const byId = new Map(pastes.map((p) => [p.id, p]));
  return NextResponse.json(
    {
      counts: { last5, lastHour, last24, paid24: paid24._count._all, earned24: Number(paid24._sum.earningMicros ?? 0n) / 1e6 },
      events: events.map((e) => ({
        id: e.id,
        at: e.createdAt.toISOString(),
        paste: byId.get(e.resourceId) ?? null,
        country: e.country,
        device: e.device,
        browser: e.browser,
        source: e.source,
        referrer: e.referrerDomain,
        paid: e.unlocked,
        earned: Number(e.earningMicros) / 1e6,
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
