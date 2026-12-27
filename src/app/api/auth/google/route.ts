import { NextResponse } from "next/server";
import { getUser, safeNext } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { googleAuthUrl, googleReady, type OAuthState } from "@/lib/google";
import { token } from "@/lib/ids";
import { setSigned } from "@/lib/signed";

/** Starts Google sign-in, or with ?link=1 connects Google to the signed-in account. */
export async function GET(req: Request) {
  if (!googleReady()) return NextResponse.redirect(new URL("/login", SITE_URL));
  const q = new URL(req.url).searchParams;
  let linkUserId: string | undefined;
  if (q.get("link")) {
    const user = await getUser();
    if (!user) return NextResponse.redirect(new URL("/login", SITE_URL));
    linkUserId = user.id;
  }
  const state: OAuthState = { state: token(), nonce: token(), verifier: token(), next: safeNext(q.get("next"), ""), linkUserId };
  await setSigned("oauth", state);
  return NextResponse.redirect(googleAuthUrl(state));
}
