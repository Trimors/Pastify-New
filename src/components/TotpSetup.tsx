"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";

type S = { error?: string; ok?: string; codes?: string[] } | undefined;
type Action = (s: S, f: FormData) => Promise<S>;

function CodeList({ codes }: { codes: string[] }) {
  const router = useRouter();
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <div className="space-y-3" role="status">
      <p className="text-sm"><span className="font-semibold">Save these backup codes now.</span> <span className="text-muted">Each one logs you in once if you lose your phone. They won&apos;t be shown again.</span></p>
      <ul className="grid max-w-xs grid-cols-2 gap-x-6 gap-y-1 rounded-lg bg-ink p-3 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigator.clipboard.writeText(codes.join("\n"))}>Copy codes</button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => { setClosed(true); router.refresh(); }}>I saved them</button>
      </div>
    </div>
  );
}

/** Makes a fresh set of backup codes after checking a current code. */
export function BackupCodes({ action }: { action: Action }) {
  const [state, run, pending] = useActionState<S, FormData>(action, undefined);
  if (state?.codes) return <CodeList key={state.codes[0]} codes={state.codes} />;
  return (
    <details>
      <summary className="cursor-pointer text-sm text-rose">Make new backup codes</summary>
      <form action={run} className="mt-3 flex flex-wrap items-start gap-2">
        <input name="code" aria-label="Current code" autoComplete="one-time-code" maxLength={14} placeholder="Current code" className="input !w-40 font-mono" />
        <button className="btn btn-secondary btn-sm" disabled={pending}>Make new codes</button>
        {state?.error && <p className="w-full text-sm text-bad">{state.error}</p>}
      </form>
    </details>
  );
}

export function TotpSetup({ start, confirm }: { start: () => Promise<{ secret: string; qr: string }>; confirm: Action }) {
  const [data, setData] = useState<{ secret: string; qr: string } | null>(null);
  const [state, run, pending] = useActionState<S, FormData>(confirm, undefined);
  if (state?.codes) return <CodeList codes={state.codes} />;
  if (!data) {
    return (
      <button className="btn btn-secondary btn-sm" onClick={async () => setData(await start())}>
        Set up two-factor sign-in
      </button>
    );
  }
  return (
    <div className="flex flex-wrap gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={data.qr} alt="Scan with your authenticator app" width={160} height={160} className="rounded-lg" />
      <div className="min-w-[220px] flex-1 space-y-3">
        <p className="text-sm text-muted">Scan the code with Google Authenticator, 1Password or Authy. Or enter this key:</p>
        <code className="block break-all rounded bg-ink px-2 py-1.5 font-mono text-xs">{data.secret}</code>
        <form action={run} className="flex flex-wrap items-start gap-2">
          <input name="code" aria-label="Authenticator code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="123456" className="input !w-36 font-mono tracking-[0.2em]" />
          <button className="btn btn-primary btn-sm" disabled={pending}>Turn on</button>
          {state?.error && <p className="w-full text-sm text-bad">{state.error}</p>}
        </form>
      </div>
    </div>
  );
}
