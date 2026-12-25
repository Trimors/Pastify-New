import "server-only";
import { customAlphabet } from "nanoid";
import { db } from "./db";

// No 0/O/1/I/L, so codes are easy to read out and type.
const part = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 4);

export function newCode() {
  return `PSTF-${part()}-${part()}`;
}

export function normaliseCode(input: string) {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export async function generateCodes(opts: { count: number; days: number; maxUses: number; expiresAt: Date | null; note: string | null }) {
  const made: string[] = [];
  for (let i = 0; i < opts.count; i++) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode();
      try {
        await db.premiumCode.create({ data: { code, days: opts.days, maxUses: opts.maxUses, expiresAt: opts.expiresAt, note: opts.note } });
        made.push(code);
        break;
      } catch {
        // collision, try another
      }
    }
  }
  return made;
}

/**
 * Redeems a gift code for the user: adds its days of Premium on top of any Premium they
 * already have. One use per person per code, and never more uses than the code allows.
 */
export async function redeemCode(userId: string, input: string) {
  const code = normaliseCode(input);
  if (!/^PSTF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) throw new Error("That code doesn't look right. It looks like PSTF-XXXX-XXXX.");
  return db.$transaction(async (tx) => {
    const c = await tx.premiumCode.findUnique({ where: { code } });
    if (!c) throw new Error("That code doesn't exist.");
    if (c.expiresAt && c.expiresAt < new Date()) throw new Error("That code has expired.");
    const mine = await tx.premiumRedemption.findUnique({ where: { codeId_userId: { codeId: c.id, userId } } });
    if (mine) throw new Error("You've already used this code.");
    const taken = await tx.premiumCode.updateMany({ where: { id: c.id, uses: { lt: c.maxUses } }, data: { uses: { increment: 1 } } });
    if (taken.count === 0) throw new Error("That code has been fully used.");
    await tx.premiumRedemption.create({ data: { codeId: c.id, userId } });
    const u = await tx.user.findUnique({ where: { id: userId }, select: { premiumUntil: true } });
    const from = u?.premiumUntil && u.premiumUntil > new Date() ? u.premiumUntil : new Date();
    const until = new Date(from.getTime() + c.days * 864e5);
    await tx.user.update({ where: { id: userId }, data: { premiumUntil: until } });
    return { days: c.days, until };
  });
}
