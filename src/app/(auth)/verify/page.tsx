import Link from "next/link";
import { findToken } from "@/lib/accounts";
import { VerifyForm } from "../AuthForms";

export const metadata = { title: "Confirm email", robots: { index: false }, referrer: "no-referrer" as const };

/** Opening the link changes nothing by itself: mail scanners open links too. The button confirms. */
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const raw = String((await searchParams).token ?? "");
  const t = await findToken(raw, ["VERIFY", "CHANGE_EMAIL"]);
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Confirm email</h1>
      {t ? (
        <>
          <p className="mb-6 mt-1 break-words text-sm text-muted">Use {t.email} for the account @{t.user.username}. Only continue if that&apos;s your account.</p>
          <VerifyForm token={raw} />
        </>
      ) : (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-muted">This link has expired or was already used. If your email still isn&apos;t confirmed, send a new link from Settings.</p>
          <Link href="/dashboard/settings" className="btn btn-secondary w-full">Open Settings</Link>
        </div>
      )}
    </>
  );
}
