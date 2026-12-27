import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/** Short-lived signed cookies that carry sign-in state between steps. `purpose` stops one being used as another. */
function mac(purpose: string, body: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return createHmac("sha256", secret).update(`signed|${purpose}|${body}`).digest("base64url");
}

export async function setSigned(purpose: string, data: object, maxAge = 600) {
  const body = Buffer.from(JSON.stringify({ d: data, exp: Date.now() + maxAge * 1000 })).toString("base64url");
  (await cookies()).set(`pf_${purpose}`, `${body}.${mac(purpose, body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function readSigned<T>(purpose: string): Promise<T | null> {
  const raw = (await cookies()).get(`pf_${purpose}`)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(mac(purpose, body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const { d, exp } = JSON.parse(Buffer.from(body, "base64url").toString());
  return exp > Date.now() ? (d as T) : null;
}

export async function clearSigned(purpose: string) {
  (await cookies()).delete(`pf_${purpose}`);
}
