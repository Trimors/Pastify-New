import Link from "next/link";
import { mailReady } from "@/lib/mail";
import { ForgotForm } from "../AuthForms";

export const metadata = { title: "Reset password" };
export const dynamic = "force-dynamic";

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Reset password</h1>
      {mailReady() ? (
        <>
          <p className="mb-6 mt-1 text-sm text-muted">We&apos;ll email you a link to choose a new one.</p>
          <ForgotForm />
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">Password reset by email isn&apos;t available yet. <Link href="/login" className="text-rose hover:underline">Back to log in</Link></p>
      )}
    </>
  );
}
