import { redirect } from "next/navigation";
import { getUser, safeNext } from "@/lib/auth";
import { googleReady } from "@/lib/google";
import { mailReady } from "@/lib/mail";
import { GoogleButton, LoginForm } from "../AuthForms";

export const metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  expired: "That took too long. Log in again.",
  google: "Google sign-in didn't finish. Try again.",
  suspended: "This account is suspended. Contact support.",
  unconfirmed: "An account already uses that email, but the email was never confirmed. Log in with your password and confirm it, or reset your password. After that, Google works too.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reset?: string }> }) {
  const { next, error, reset } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Log in</h1>
      {reset && <p role="status" className="mb-5 text-sm text-ok">Password saved. Log in with it now.</p>}
      {error && ERRORS[error] && <p role="alert" className="mb-5 text-sm text-bad">{ERRORS[error]}</p>}
      {googleReady() && <GoogleButton next={next} />}
      <LoginForm next={next} canReset={mailReady()} />
    </>
  );
}
