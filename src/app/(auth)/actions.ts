"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, createSession, hashPassword, safeNext, verifyPassword } from "@/lib/auth";
import { beginSession, checkSecondFactor, confirmEmail, createAccount, emailSchema, passwordSchema, resetPassword, sendLink, termsSchema, usernameSchema } from "@/lib/accounts";
import { mailReady } from "@/lib/mail";
import { rateLimit } from "@/lib/ratelimit";
import { clearSigned, readSigned } from "@/lib/signed";
import type { GoogleProfile } from "@/lib/google";

export type AuthState = { error?: string; ok?: string; email?: string; username?: string } | undefined;

const signupSchema = z.object({ email: emailSchema, username: usernameSchema, password: passwordSchema, terms: termsSchema });

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const keep = { email: String(form.get("email") || ""), username: String(form.get("username") || "") };
  if (!(await rateLimit(`signup:${await clientIp()}`, 10, 3600))) return { ...keep, error: "Too many sign-ups from this network. Try again later." };
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ...keep, error: parsed.error.issues[0].message };
  const { email, username, password } = parsed.data;
  const exists = await db.user.findFirst({ where: { OR: [{ email }, { username }] }, select: { email: true } });
  if (exists) return { ...keep, error: exists.email === email ? "An account with this email already exists. Log in instead." : "That username is taken." };

  const user = await createAccount({ email, username, passwordHash: await hashPassword(password), verified: false });
  if (mailReady()) after(() => sendLink(user, "VERIFY", email));
  await createSession(user.id);
  redirect(safeNext(String(form.get("next") || ""), "/dashboard?welcome=1"));
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") || "").trim().toLowerCase().slice(0, 200);
  if (!(await rateLimit(`login:${await clientIp()}`, 20, 900)) || !(await rateLimit(`login:${email}`, 10, 900)))
    return { error: "Too many attempts. Wait 15 minutes.", email };
  const user = await db.user.findUnique({ where: { email } });
  if (!(await verifyPassword(String(form.get("password") || ""), user?.passwordHash)) || !user) return { error: "Email or password is wrong.", email };
  if (user.status !== "ACTIVE") return { error: "This account is suspended. Contact support.", email };
  redirect(await beginSession(user, safeNext(String(form.get("next") || ""))));
}

/** Second step for accounts with two-factor sign-in on. */
export async function loginCode(_: AuthState, form: FormData): Promise<AuthState> {
  const pending = await readSigned<{ uid: string; next: string }>("2fa");
  if (!pending) redirect("/login?error=expired");
  if (!(await rateLimit(`2fa:${pending.uid}`, 10, 900))) return { error: "Too many attempts. Wait 15 minutes." };
  const user = await db.user.findUnique({ where: { id: pending.uid } });
  if (!user || user.status !== "ACTIVE") redirect("/login?error=expired");
  if (!(await checkSecondFactor(user, String(form.get("code") || "")))) return { error: "That code didn't match." };
  await clearSigned("2fa");
  await createSession(user.id);
  redirect(safeNext(pending.next));
}

/** Always answers the same, so nobody can use this to find out who has an account. */
export async function forgotPassword(_: AuthState, form: FormData): Promise<AuthState> {
  if (!mailReady()) return { error: "Email isn't set up on this site yet." };
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const email = parsed.data;
  if (!(await rateLimit(`forgot:${await clientIp()}`, 10, 3600))) return { error: "Too many requests. Try again in an hour.", email };
  after(async () => {
    if (!(await rateLimit(`forgot:${email}`, 3, 3600))) return;
    const user = await db.user.findUnique({ where: { email } });
    if (user?.status === "ACTIVE") await sendLink(user, "RESET", email);
  });
  return { ok: "If an account uses that email, a reset link is on its way. Check your spam folder too." };
}

export async function chooseNewPassword(_: AuthState, form: FormData): Promise<AuthState> {
  if (!(await rateLimit(`reset:${await clientIp()}`, 20, 3600))) return { error: "Too many attempts. Try again later." };
  const parsed = passwordSchema.safeParse(form.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await resetPassword(String(form.get("token") || ""), await hashPassword(parsed.data)))) return { error: "This link has expired or was already used. Ask for a new one." };
  redirect("/login?reset=1");
}

export async function confirmEmailAction(_: AuthState, form: FormData): Promise<AuthState> {
  const r = await confirmEmail(String(form.get("token") || ""));
  return r.ok ? { ok: "Your email is confirmed." } : { error: r.error };
}

const googleSignupSchema = z.object({ username: usernameSchema, terms: termsSchema });

/** Last step for a new Google account: pick a username and accept the terms. */
export async function finishGoogleSignup(_: AuthState, form: FormData): Promise<AuthState> {
  const g = await readSigned<GoogleProfile & { next: string }>("gsignup");
  if (!g) redirect("/login?error=expired");
  const username = String(form.get("username") || "");
  if (!(await rateLimit(`signup:${await clientIp()}`, 10, 3600))) return { username, error: "Too many sign-ups from this network. Try again later." };
  const parsed = googleSignupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { username, error: parsed.error.issues[0].message };
  const exists = await db.user.findFirst({ where: { OR: [{ email: g.email }, { googleId: g.sub }, { username: parsed.data.username }] }, select: { username: true } });
  if (exists) return { username, error: exists.username === parsed.data.username ? "That username is taken." : "You already have an account. Log in instead." };
  const user = await createAccount({ email: g.email, username: parsed.data.username, googleId: g.sub, verified: true });
  await clearSigned("gsignup");
  await createSession(user.id);
  redirect(safeNext(g.next, "/dashboard?welcome=1"));
}
