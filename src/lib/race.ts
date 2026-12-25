import "server-only";
import { db } from "./db";

export type RaceRow = { place: number; userId: string; name: string; earnedMicros: bigint; prizeCents: number };

/** The race running now, else the next one, else the most recent finished one. */
export async function featuredRace() {
  const now = new Date();
  return (
    (await db.race.findFirst({ where: { startsAt: { lte: now }, endsAt: { gt: now } }, orderBy: { endsAt: "asc" } })) ??
    (await db.race.findFirst({ where: { startsAt: { gt: now } }, orderBy: { startsAt: "asc" } })) ??
    (await db.race.findFirst({ where: { endsAt: { lte: now } }, orderBy: { endsAt: "desc" } }))
  );
}

export function raceState(r: { startsAt: Date; endsAt: Date }) {
  const now = Date.now();
  if (now < r.startsAt.getTime()) return "upcoming" as const;
  if (now < r.endsAt.getTime()) return "live" as const;
  return "finished" as const;
}

/**
 * Creators ranked by what they earned inside the race window: paid views plus their
 * share of Premium sales, minus refunds. Suspended accounts are left out.
 */
export async function leaderboard(r: { startsAt: Date; endsAt: Date; prizes: number[] }, limit = 25): Promise<RaceRow[]> {
  const rows = await db.$queryRaw<{ userId: string; username: string; displayName: string | null; show: boolean; earned: bigint }[]>`
    SELECT l."userId", u.username, u."displayName", u."showOnLeaderboard" AS show, SUM(l."amountMicros") AS earned
    FROM "LedgerEntry" l JOIN "User" u ON u.id = l."userId"
    WHERE l.type IN ('EARNING', 'PREMIUM_SALE', 'PREMIUM_REFUND')
      AND l."createdAt" >= ${r.startsAt} AND l."createdAt" < ${r.endsAt}
      AND u.status = 'ACTIVE'
    GROUP BY l."userId", u.username, u."displayName", u."showOnLeaderboard"
    HAVING SUM(l."amountMicros") > 0
    ORDER BY earned DESC, l."userId" ASC
    LIMIT ${limit}`;
  return rows.map((x, i) => ({
    place: i + 1,
    userId: x.userId,
    name: x.show ? `@${x.username}` : "Anonymous creator",
    earnedMicros: BigInt(x.earned),
    prizeCents: r.prizes[i] ?? 0,
  }));
}

/** Credits prizes to the winners once a race has finished. Safe to call twice: it pays only once. */
export async function payRace(raceId: string) {
  const race = await db.race.findUnique({ where: { id: raceId } });
  if (!race) throw new Error("Race not found.");
  if (raceState(race) !== "finished") throw new Error("The race hasn't finished yet.");
  if (race.paidAt) throw new Error("Prizes were already paid.");
  const rows = await leaderboard(race, race.prizes.length || 1);
  return db.$transaction(async (tx) => {
    const claimed = await tx.race.updateMany({ where: { id: raceId, paidAt: null }, data: { paidAt: new Date() } });
    if (claimed.count === 0) throw new Error("Prizes were already paid.");
    let paid = 0;
    for (const row of rows) {
      if (row.prizeCents <= 0) continue;
      await tx.ledgerEntry.create({
        data: { userId: row.userId, type: "ADJUSTMENT", amountMicros: BigInt(row.prizeCents) * 10_000n, refId: raceId, note: `Race prize, place ${row.place}: ${race.title}` },
      });
      paid++;
    }
    return { paid };
  });
}
