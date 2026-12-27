import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/ids";
import { relTime } from "@/lib/format";
import { SimpleForm } from "@/components/SimpleForm";
import { BackupCodes, TotpSetup } from "@/components/TotpSetup";
import { googleReady } from "@/lib/google";
import { mailReady } from "@/lib/mail";
import { changeEmail, changePassword, confirmTotp, deleteAccount, disableTotp, disconnectGoogle, regenerateCodes, resendVerification, saveProfile, sendPasswordLink, signOutOthers, startTotp } from "./actions";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Settings" };

const GOOGLE_MSG: Record<string, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Google connected." },
  taken: { ok: false, text: "That Google account is connected to another Pastify account." },
  failed: { ok: false, text: "Google didn't finish connecting. Try again." },
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const user = await requireUser();
  const msg = GOOGLE_MSG[(await searchParams).google ?? ""];
  const mail = mailReady();
  const current = sha256((await cookies()).get("pf_session")?.value ?? "");
  const sessions = await db.session.findMany({ where: { userId: user.id, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" sub="Profile, password, two-factor sign-in and sessions." />

      <Section title="Profile" desc={`Shown on your public page at /u/${user.username}.`}>
        <SimpleForm action={saveProfile} submit="Save profile">
          <div>
            <label className="label" htmlFor="displayName">Display name</label>
            <input id="displayName" name="displayName" defaultValue={user.displayName ?? ""} maxLength={40} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="bio">Bio</label>
            <textarea id="bio" name="bio" defaultValue={user.bio ?? ""} maxLength={280} rows={3} className="input resize-none" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="showOnLeaderboard" defaultChecked={user.showOnLeaderboard} className="accent-[#D13BD0]" />
            Show me on the leaderboard <span className="text-muted">(otherwise you appear as Anonymous creator)</span>
          </label>
        </SimpleForm>
      </Section>

      <Section title="Account" desc="Your username can't be changed.">
        <dl className="grid grid-cols-[120px_1fr] gap-2 text-sm">
          <dt className="text-muted">Email</dt><dd className="min-w-0 break-words">{user.email}{mail && <span className={`ml-2 text-xs ${user.emailVerifiedAt ? "text-ok" : "text-warn"}`}>{user.emailVerifiedAt ? "Confirmed" : "Not confirmed"}</span>}</dd>
          <dt className="text-muted">Username</dt><dd>@{user.username}</dd>
          <dt className="text-muted">Joined</dt><dd>{user.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</dd>
        </dl>
        {mail && !user.emailVerifiedAt && (
          <SimpleForm action={resendVerification} submit="Send confirmation link" className="mt-4 space-y-3">{null}</SimpleForm>
        )}
        {mail && user.passwordHash && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-rose">Change email</summary>
            <SimpleForm action={changeEmail} submit="Send link to new email" className="mt-3 space-y-3">
              <input name="email" type="email" aria-label="New email" placeholder="New email" autoComplete="email" className="input" required />
              <input name="password" type="password" aria-label="Current password" placeholder="Current password" autoComplete="current-password" className="input" required />
            </SimpleForm>
          </details>
        )}
      </Section>

      {(googleReady() || user.googleId) && (
        <Section title="Google" desc={user.googleId ? "Connected. You can log in with Google." : "Connect Google to log in with one click."}>
          {msg && <p role="status" className={`mb-3 text-sm ${msg.ok ? "text-ok" : "text-bad"}`}>{msg.text}</p>}
          {!user.googleId ? (
            <a href="/api/auth/google?link=1" className="btn btn-secondary btn-sm">Connect Google</a>
          ) : user.passwordHash ? (
            <SimpleForm action={disconnectGoogle} submit="Disconnect" className="flex flex-wrap items-start gap-2">
              <input name="password" type="password" aria-label="Current password" placeholder="Current password" autoComplete="current-password" className="input !w-56" required />
            </SimpleForm>
          ) : (
            <p className="text-sm text-muted">To disconnect it, set a password first.</p>
          )}
        </Section>
      )}

      <Section title="Password" desc={user.passwordHash ? undefined : "You log in with Google and have no password yet."}>
        {!user.passwordHash ? (
          mail ? <SimpleForm action={sendPasswordLink} submit="Email me a link to set one">{null}</SimpleForm> : <p className="text-sm text-muted">Setting one needs email, which isn&apos;t available yet.</p>
        ) : (
        <SimpleForm action={changePassword} submit="Change password">
          <input name="current" type="password" placeholder="Current password" autoComplete="current-password" className="input" required />
          <input name="next" type="password" placeholder="New password" autoComplete="new-password" minLength={8} className="input" required />
        </SimpleForm>
        )}
      </Section>

      <Section title="Two-factor sign-in" desc="Ask for a code from your authenticator app when you log in.">
        {user.totpEnabled ? (
          <div className="space-y-3">
            <p className="text-sm text-ok">On <span className="text-muted">· {user.recoveryCodes.length} backup codes left</span></p>
            <BackupCodes action={regenerateCodes} />
            <SimpleForm action={disableTotp} submit="Turn off" variant="danger" className="flex flex-wrap items-start gap-2">
              <input name="code" aria-label="Current code" autoComplete="one-time-code" maxLength={14} placeholder="Current code" className="input !w-40 font-mono" />
            </SimpleForm>
          </div>
        ) : (
          <TotpSetup start={startTotp} confirm={confirmTotp} />
        )}
      </Section>

      <Section title="Active sessions">
        <ul className="divide-y divide-line text-sm">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 py-2.5">
              <span className="min-w-0">
                <span className="block truncate">{s.userAgent?.slice(0, 80) ?? "Unknown device"}</span>
                <span className="font-mono text-xs text-muted">{s.ip} · {relTime(s.createdAt)}</span>
              </span>
              {s.id === current && <span className="chip chip-public">This device</span>}
            </li>
          ))}
        </ul>
        {sessions.length > 1 && (
          <form action={signOutOthers} className="mt-3">
            <button className="btn btn-secondary btn-sm">Sign out other devices</button>
          </form>
        )}
      </Section>

      <Section title="Delete account" desc="Deletes your pastes and unpaid balance. This can't be undone.">
        <SimpleForm action={deleteAccount} submit="Delete account" variant="danger">
          <input name="confirm" placeholder={`Type ${user.username}`} className="input" />
          {user.passwordHash && <input name="password" type="password" placeholder="Password" className="input" />}
        </SimpleForm>
      </Section>
    </div>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <p className="font-semibold">{title}</p>
      {desc && <p className="mb-4 text-sm text-muted">{desc}</p>}
      <div className={desc ? "" : "mt-4"}>{children}</div>
    </section>
  );
}
