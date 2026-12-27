"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { sha256 } from "@/lib/ids";
import { SITE_NAME } from "@/lib/config";
import { checkSecondFactor, emailSchema, newRecoveryCodes, passwordSchema, sendLink } from "@/lib/accounts";
import { mailReady, sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/ratelimit";

type S = { error?: string; ok?: string; codes?: string[] } | undefined;

/** Slows down guessing a password or code from a stolen session. */
const guard = (userId: string) => rateLimit(`reauth:${userId}`, 10, 900);
const SLOW = { error: "Too many attempts. Wait 15 minutes." };

export async function saveProfile(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  const displayName = String(form.get("displayName") || "").trim().slice(0, 40) || null;
  const bio = String(form.get("bio") || "").trim().slice(0, 280) || null;
  await db.user.update({
    where: { id: user.id },
    data: { displayName, bio, showOnLeaderboard: form.get("showOnLeaderboard") === "on" },
  });
  revalidatePath("/dashboard/settings");
  return { ok: "Saved." };
}

export async function changePassword(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  const current = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  if (!(await guard(user.id))) return SLOW;
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Current password is wrong." };
  const parsed = passwordSchema.safeParse(next);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  const raw = (await cookies()).get("pf_session")?.value;
  await db.session.deleteMany({ where: { userId: user.id, NOT: { id: sha256(raw ?? "") } } });
  await db.emailToken.deleteMany({ where: { userId: user.id, type: "RESET" } });
  after(() => sendMail({
    to: user.email,
    subject: "Your Pastify password was changed",
    lines: [`Hi ${user.username},`, "Your password was just changed and other devices were signed out."],
    footer: "If this wasn't you, reset your password right away from the log in page.",
  }));
  return { ok: "Password changed. Other devices were signed out." };
}

export async function startTotp(): Promise<{ secret: string; qr: string }> {
  const user = await requireUser();
  // Restarting setup would switch two-factor off, so that needs a code first (disableTotp).
  if (user.totpEnabled) throw new Error("Two-factor sign-in is already on.");
  const secret = authenticator.generateSecret();
  await db.user.update({ where: { id: user.id }, data: { totpSecret: secret, totpEnabled: false } });
  const uri = authenticator.keyuri(user.email, SITE_NAME, secret);
  return { secret, qr: await QRCode.toDataURL(uri, { margin: 1, width: 200, color: { dark: "#0B0710", light: "#F7F2FA" } }) };
}

export async function confirmTotp(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  const code = String(form.get("code") || "").replace(/\s/g, "");
  if (user.totpEnabled) return { error: "Two-factor sign-in is already on." };
  if (!(await guard(user.id))) return SLOW;
  if (!user.totpSecret || !authenticator.check(code, user.totpSecret)) return { error: "That code didn't match. Try the next one." };
  await db.user.update({ where: { id: user.id }, data: { totpEnabled: true } });
  // No revalidate here: it would replace the page before the codes could be read.
  return { ok: "Two-factor sign-in is on.", codes: await newRecoveryCodes(user.id) };
}

export async function disableTotp(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  if (!(await guard(user.id))) return SLOW;
  if (!user.totpEnabled || !(await checkSecondFactor(user, String(form.get("code") || "")))) return { error: "That code didn't match." };
  await db.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecret: null, recoveryCodes: [] } });
  revalidatePath("/dashboard/settings");
  return { ok: "Two-factor sign-in is off." };
}

export async function signOutOthers() {
  const user = await requireUser();
  const raw = (await cookies()).get("pf_session")?.value;
  await db.session.deleteMany({ where: { userId: user.id, NOT: { id: sha256(raw ?? "") } } });
  revalidatePath("/dashboard/settings");
}

export async function deleteAccount(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  if (!(await guard(user.id))) return SLOW;
  if (user.passwordHash && !(await verifyPassword(String(form.get("password") || ""), user.passwordHash))) return { error: "Password is wrong." };
  if (form.get("confirm") !== user.username) return { error: "Type your username to confirm." };
  await destroySession();
  await db.user.delete({ where: { id: user.id } });
  redirect("/");
}

/** New set of backup codes; the old ones stop working. */
export async function regenerateCodes(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  if (!(await guard(user.id))) return SLOW;
  if (!user.totpEnabled || !(await checkSecondFactor(user, String(form.get("code") || "")))) return { error: "That code didn't match." };
  return { ok: "Your old backup codes no longer work.", codes: await newRecoveryCodes(user.id) };
}

export async function resendVerification(): Promise<S> {
  const user = await requireUser();
  if (user.emailVerifiedAt) return { ok: "Your email is already confirmed." };
  if (!mailReady()) return { error: "Email isn't set up on this site yet." };
  if (!(await rateLimit(`verify:${user.id}`, 5, 3600))) return { error: "Too many emails. Try again in an hour." };
  return (await sendLink(user, "VERIFY", user.email)) ? { ok: `Link sent to ${user.email}.` } : { error: "The email couldn't be sent. Try again later." };
}

export async function changeEmail(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  if (!mailReady()) return { error: "Email isn't set up on this site yet." };
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await guard(user.id))) return SLOW;
  if (!user.passwordHash) return { error: "Set a password first." };
  if (!(await verifyPassword(String(form.get("password") || ""), user.passwordHash))) return { error: "Password is wrong." };
  if (parsed.data === user.email) return { error: "That's already your email." };
  if (await db.user.findUnique({ where: { email: parsed.data }, select: { id: true } })) return { error: "Another account already uses that email." };
  if (!(await rateLimit(`verify:${user.id}`, 5, 3600))) return { error: "Too many emails. Try again in an hour." };
  return (await sendLink(user, "CHANGE_EMAIL", parsed.data)) ? { ok: `Open the link we sent to ${parsed.data} to finish.` } : { error: "The email couldn't be sent. Try again later." };
}

/** Google-only accounts get their first password through an emailed link. */
export async function sendPasswordLink(): Promise<S> {
  const user = await requireUser();
  if (!mailReady()) return { error: "Email isn't set up on this site yet." };
  if (!(await rateLimit(`forgot:${user.email}`, 3, 3600))) return { error: "Too many emails. Try again in an hour." };
  return (await sendLink(user, "RESET", user.email)) ? { ok: `Link sent to ${user.email}.` } : { error: "The email couldn't be sent. Try again later." };
}

export async function disconnectGoogle(_: S, form: FormData): Promise<S> {
  const user = await requireUser();
  if (!(await guard(user.id))) return SLOW;
  if (!user.passwordHash) return { error: "Set a password first, or you couldn't log in." };
  if (!(await verifyPassword(String(form.get("password") || ""), user.passwordHash))) return { error: "Password is wrong." };
  await db.user.update({ where: { id: user.id }, data: { googleId: null } });
  revalidatePath("/dashboard/settings");
  return { ok: "Google disconnected." };
}
