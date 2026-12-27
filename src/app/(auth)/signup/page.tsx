import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getUser, safeNext } from "@/lib/auth";
import { googleReady } from "@/lib/google";
import { db } from "@/lib/db";
import { GoogleButton, SignupForm } from "../AuthForms";

export const metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  const ref = (await cookies()).get("pf_ref")?.value;
  const referrer = ref ? await db.user.findUnique({ where: { referralCode: ref }, select: { username: true } }) : null;
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Create account</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Free. Start earning from your pastes today.</p>
      {googleReady() && <GoogleButton next={next} />}
      <SignupForm referred={referrer?.username} next={next} />
    </>
  );
}
