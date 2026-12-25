"use server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { redeemCode } from "@/lib/codes";
import { rateLimit } from "@/lib/ratelimit";

export async function redeemAction(_: { error?: string; ok?: string } | undefined, form: FormData) {
  const user = await requireUser();
  if (!(await rateLimit(`redeem:${user.id}`, 10, 3600))) return { error: "Too many tries. Wait an hour." };
  try {
    const r = await redeemCode(user.id, String(form.get("code") || ""));
    revalidatePath("/profile");
    return { ok: `Code redeemed: ${r.days} days of Premium added. Active until ${r.until.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.` };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "You've already used this code." };
    return { error: e instanceof Error ? e.message : "Couldn't redeem that code." };
  }
}
