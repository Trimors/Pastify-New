import "server-only";
import { createHash } from "crypto";
import { SITE_URL } from "./config";

export function googleReady() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export const GOOGLE_CALLBACK = `${SITE_URL}/api/auth/google/callback`;
export type OAuthState = { state: string; nonce: string; verifier: string; next: string; linkUserId?: string };
export type GoogleProfile = { sub: string; email: string };

export function googleAuthUrl(s: OAuthState) {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: GOOGLE_CALLBACK,
    response_type: "code",
    scope: "openid email",
    state: s.state,
    nonce: s.nonce,
    code_challenge: createHash("sha256").update(s.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return u;
}

/** Swaps the code for the person's Google id and confirmed email. */
export async function googleProfile(code: string, s: OAuthState): Promise<GoogleProfile | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: GOOGLE_CALLBACK,
      grant_type: "authorization_code",
      code_verifier: s.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("Google sign-in failed:", res.status);
    return null;
  }
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) return null;
  // The token came straight from Google over TLS, so its claims are checked but its signature needn't be.
  const c = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString());
  const ok =
    (c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com") &&
    c.aud === process.env.GOOGLE_CLIENT_ID &&
    c.exp * 1000 > Date.now() &&
    c.nonce === s.nonce &&
    c.email_verified === true &&
    typeof c.sub === "string" &&
    typeof c.email === "string";
  return ok ? { sub: c.sub, email: c.email.toLowerCase() } : null;
}
