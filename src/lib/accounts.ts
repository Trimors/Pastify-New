import "server-only";
import { cookies } from "next/headers";
import type { EmailTokenType, User } from "@prisma/client";
import { customAlphabet } from "nanoid";
import { authenticator } from "otplib";
import { z } from "zod";
import { db } from "./db";
import { createSession } from "./auth";
import { refCode, sha256, token } from "./ids";
import { mailReady, sendMail } from "./mail";
import { setSigned } from "./signed";

const RESERVED = new Set(["admin", "api", "dashboard", "login", "signup", "logout", "new", "explore", "earn", "pricing", "legal", "report", "docs", "u", "l", "r", "pastify", "support", "help", "settings", "forgot", "reset", "verify", "race", "profile", "switch", "parallel7"]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "Username: 3–24 letters, numbers or underscores.")
  .refine((u) => !RESERVED.has(u), "That username is taken.");
export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email.").max(200);
/** bcrypt only reads the first 72 bytes. */
export const passwordSchema = z.string().min(8, "Password needs at least 8 characters.").refine((p) => Buffer.byteLength(p) <= 72, "Password is too long (72 characters at most).");
export const termsSchema = z.literal("on", { errorMap: () => ({ message: "Confirm you are 18+ and accept the terms." }) });

export const isAdminEmail = (email: string) => !!process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().toLowerCase() === email;

export async function createAccount(a: { email: string; username: string; passwordHash?: string; googleId?: string; verified: boolean }) {
  const ref = (await cookies()).get("pf_ref")?.value;
  const referrer = ref ? await db.user.findUnique({ where: { referralCode: ref }, select: { id: true } }) : null;
  let code = refCode();
  while (await db.user.findUnique({ where: { referralCode: code }, select: { id: true } })) code = refCode();
  // Admin needs a proven address. Without email set up we can't prove it, so only the very first admin gets in that way.
  const admin = isAdminEmail(a.email) && (a.verified || (!mailReady() && (await db.user.count({ where: { role: "ADMIN" } })) === 0));
  return db.user.create({
    data: {
      email: a.email,
      username: a.username,
      displayName: a.username,
      passwordHash: a.passwordHash,
      googleId: a.googleId,
      emailVerifiedAt: a.verified ? new Date() : null,
      referralCode: code,
      referredById: referrer?.id,
      role: admin ? "ADMIN" : "USER",
    },
  });
}

/** Signs in, or asks for the second factor first. Returns where to go. */
export async function beginSession(user: Pick<User, "id" | "totpEnabled" | "totpSecret">, next: string) {
  if (user.totpEnabled && user.totpSecret) {
    await setSigned("2fa", { uid: user.id, next });
    return "/login/code";
  }
  await createSession(user.id);
  return next;
}

const backupCode = customAlphabet("abcdefghjkmnpqrstuvwxyz23456789", 10);
const normCode = (c: string) => c.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function newRecoveryCodes(userId: string) {
  const codes = Array.from({ length: 8 }, () => backupCode());
  await db.user.update({ where: { id: userId }, data: { recoveryCodes: codes.map(sha256) } });
  return codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`);
}

/** Authenticator code, or a backup code (which is used up). */
export async function checkSecondFactor(user: Pick<User, "id" | "totpSecret">, input: string) {
  const code = normCode(input);
  if (/^\d{6}$/.test(code)) return !!user.totpSecret && authenticator.check(code, user.totpSecret);
  if (code.length !== 10) return false;
  const hash = sha256(code);
  const used = await db.$executeRaw`UPDATE "User" SET "recoveryCodes" = array_remove("recoveryCodes", ${hash}) WHERE "id" = ${user.id} AND ${hash} = ANY("recoveryCodes")`;
  return used === 1;
}

const TTL_HOURS: Record<EmailTokenType, number> = { VERIFY: 48, RESET: 1, CHANGE_EMAIL: 24 };

/** Emails a single-use link. A newer link replaces older ones of the same type. */
export async function sendLink(user: Pick<User, "id" | "username">, type: EmailTokenType, email: string) {
  const raw = token();
  await db.$transaction([
    db.emailToken.deleteMany({ where: { userId: user.id, type } }),
    db.emailToken.create({ data: { id: sha256(raw), userId: user.id, type, email, expiresAt: new Date(Date.now() + TTL_HOURS[type] * 36e5) } }),
  ]);
  if (type === "RESET")
    return sendMail({
      to: email,
      subject: "Reset your Pastify password",
      lines: [`Hi ${user.username},`, "Use this link to choose a new password. It works once and expires in 1 hour."],
      button: { label: "Choose a new password", path: `/reset?token=${raw}` },
      footer: "If you didn't ask for this, ignore this email. Your password stays the same.",
    });
  return sendMail({
    to: email,
    subject: "Confirm your email for Pastify",
    lines: [`Hi ${user.username},`, `Confirm this address for your Pastify account. The link expires in ${TTL_HOURS[type]} hours.`],
    button: { label: "Confirm email", path: `/verify?token=${raw}` },
  });
}

export async function findToken(raw: string, types: EmailTokenType[]) {
  if (!raw) return null;
  const t = await db.emailToken.findUnique({ where: { id: sha256(raw) }, include: { user: true } });
  if (!t || !types.includes(t.type) || t.expiresAt < new Date() || t.user.status !== "ACTIVE") return null;
  // Links for an address the account no longer uses are dead.
  if (t.type !== "CHANGE_EMAIL" && t.email !== t.user.email) return null;
  return t;
}

export async function resetPassword(raw: string, passwordHash: string) {
  const t = await findToken(raw, ["RESET"]);
  if (!t) return false;
  return db.$transaction(async (tx) => {
    // Deleting is what claims the link, so two requests can't both use it.
    if ((await tx.emailToken.deleteMany({ where: { id: t.id } })).count !== 1) return false;
    const firstProof = !t.user.emailVerifiedAt;
    await tx.user.update({
      where: { id: t.userId },
      data: {
        passwordHash,
        emailVerifiedAt: t.user.emailVerifiedAt ?? new Date(),
        ...(isAdminEmail(t.email) ? { role: "ADMIN" as const } : {}),
        // Someone else may have opened this account with the owner's address: drop their ways in.
        ...(firstProof ? { googleId: null } : {}),
      },
    });
    if (firstProof) await tx.apiKey.deleteMany({ where: { userId: t.userId } });
    await tx.session.deleteMany({ where: { userId: t.userId } });
    await tx.emailToken.deleteMany({ where: { userId: t.userId } });
    return true;
  });
}

export async function confirmEmail(raw: string): Promise<{ ok: boolean; error?: string }> {
  const t = await findToken(raw, ["VERIFY", "CHANGE_EMAIL"]);
  if (!t) return { ok: false, error: "This link has expired or was already used." };
  if (t.type === "CHANGE_EMAIL" && (await db.user.findUnique({ where: { email: t.email }, select: { id: true } })))
    return { ok: false, error: "Another account already uses that email." };
  const done = await db.$transaction(async (tx) => {
    if ((await tx.emailToken.deleteMany({ where: { id: t.id } })).count !== 1) return false;
    await tx.user.update({ where: { id: t.userId }, data: { email: t.email, emailVerifiedAt: new Date(), ...(isAdminEmail(t.email) ? { role: "ADMIN" as const } : {}) } });
    if (t.type === "CHANGE_EMAIL") await tx.emailToken.deleteMany({ where: { userId: t.userId } });
    return true;
  });
  if (!done) return { ok: false, error: "This link has expired or was already used." };
  if (t.type === "CHANGE_EMAIL")
    await sendMail({
      to: t.user.email,
      subject: "Your Pastify email was changed",
      lines: [`Hi ${t.user.username},`, "The email address on your Pastify account was changed, so this address no longer signs in to it."],
      footer: "If this wasn't you, contact us right away.",
    });
  return { ok: true };
}
