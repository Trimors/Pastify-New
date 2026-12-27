import { NextResponse } from "next/server";
import { beginSession, isAdminEmail } from "@/lib/accounts";
import { getUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { db } from "@/lib/db";
import { googleProfile, googleReady, type GoogleProfile, type OAuthState } from "@/lib/google";
import { clearSigned, readSigned, setSigned } from "@/lib/signed";

const go = (path: string) => NextResponse.redirect(new URL(path, SITE_URL));

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const s = await readSigned<OAuthState>("oauth");
  await clearSigned("oauth");
  const back = s?.linkUserId ? "/dashboard/settings?google=failed" : "/login?error=google";
  const code = q.get("code");
  if (!googleReady() || !s || !code || q.get("state") !== s.state) return go(back);

  let g: GoogleProfile | null = null;
  try {
    g = await googleProfile(code, s);
  } catch (e) {
    console.error("Google sign-in failed:", e instanceof Error ? e.message : e);
  }
  if (!g) return go(back);

  const linked = await db.user.findUnique({ where: { googleId: g.sub } });

  if (s.linkUserId) {
    const me = await getUser();
    if (!me || me.id !== s.linkUserId) return go("/login");
    if (linked && linked.id !== me.id) return go("/dashboard/settings?google=taken");
    await db.user.update({
      where: { id: me.id },
      data: { googleId: g.sub, ...(me.email === g.email && !me.emailVerifiedAt ? { emailVerifiedAt: new Date(), ...(isAdminEmail(me.email) ? { role: "ADMIN" as const } : {}) } : {}) },
    });
    return go("/dashboard/settings?google=connected");
  }

  let user = linked;
  if (!user) {
    const same = await db.user.findUnique({ where: { email: g.email } });
    if (same) {
      // Never join an account whose email was never proven: a stranger could have opened it with this address.
      if (!same.emailVerifiedAt || same.googleId) return go("/login?error=unconfirmed");
      user = await db.user.update({ where: { id: same.id }, data: { googleId: g.sub } });
    }
  }
  if (!user) {
    await setSigned("gsignup", { ...g, next: s.next }, 1800);
    return go("/signup/google");
  }
  if (user.status !== "ACTIVE") return go("/login?error=suspended");
  return go(await beginSession(user, s.next || "/dashboard"));
}
