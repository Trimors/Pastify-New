import Link from "next/link";
import { findToken } from "@/lib/accounts";
import { ResetForm } from "../AuthForms";

export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const raw = String((await searchParams).token ?? "");
  const t = await findToken(raw, ["RESET"]);
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Choose a new password</h1>
      {t ? <ResetForm token={raw} /> : (
        <div className="space-y-4">
          <p className="text-sm text-muted">This link has expired or was already used.</p>
          <Link href="/forgot" className="btn btn-primary w-full">Send a new link</Link>
        </div>
      )}
    </>
  );
}
