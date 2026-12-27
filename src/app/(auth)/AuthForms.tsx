"use client";
import Link from "next/link";
import { useActionState } from "react";
import { chooseNewPassword, confirmEmailAction, finishGoogleSignup, forgotPassword, login, loginCode, signup, type AuthState } from "./actions";

const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

function Status({ state }: { state: AuthState }) {
  if (state?.error) return <p role="alert" className="text-sm text-bad">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm text-ok">{state.ok}</p>;
  return null;
}

function Terms() {
  return (
    <label className="flex items-start gap-2 text-sm text-muted">
      <input type="checkbox" name="terms" required className="mt-1 accent-[#D13BD0]" />
      <span>
        I am 18 or older and accept the <Link href="/legal/terms" className="text-rose hover:underline">Terms</Link> and{" "}
        <Link href="/legal/content" className="text-rose hover:underline">Content policy</Link>.
      </span>
    </label>
  );
}

function Username({ value }: { value?: string }) {
  return (
    <div>
      <label className="label" htmlFor="username">Username</label>
      <input id="username" name="username" required pattern="[A-Za-z0-9_]{3,24}" title="3–24 letters, numbers or underscores" autoComplete="username" defaultValue={value} className="input" placeholder="yourname" />
    </div>
  );
}

export function GoogleButton({ next }: { next?: string }) {
  return (
    <>
      {/* A plain link: this leaves the site, so it must not be prefetched. */}
      <a href={withNext("/api/auth/google", next)} className="btn btn-secondary w-full">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
          <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" />
          <path fill="#EA4335" d="M12 4.7c1.8 0 3.3.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-5 6.7-5z" />
        </svg>
        Continue with Google
      </a>
      <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
    </>
  );
}

export function LoginForm({ next, canReset }: { next?: string; canReset: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={state?.email} />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="password">Password</label>
          {canReset && <Link href="/forgot" className="text-xs text-rose hover:underline">Forgot password?</Link>}
        </div>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p className="text-center text-sm text-muted">
        New here? <Link href={withNext("/signup", next)} className="text-rose hover:underline">Create an account</Link>
      </p>
    </form>
  );
}

export function CodeForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginCode, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="code">Code</label>
        <input id="code" name="code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} autoFocus required className="input font-mono tracking-[0.2em]" placeholder="123456" maxLength={14} />
        <p className="mt-2 text-xs text-muted">Lost your phone? Enter one of your backup codes instead.</p>
      </div>
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Checking…" : "Continue"}</button>
      <p className="text-center text-sm"><Link href="/login" className="text-rose hover:underline">Back to log in</Link></p>
    </form>
  );
}

export function SignupForm({ referred, next }: { referred?: string; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      {referred && <p className="rounded-lg border border-pink/30 bg-pink/10 px-3 py-2 text-sm text-rose">Invited by {referred}</p>}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className="input" />
      </div>
      <Username value={state?.username} />
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
        <p className="mt-2 text-xs text-muted">At least 8 characters.</p>
      </div>
      <Terms />
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p className="text-center text-sm text-muted">
        Have an account? <Link href={withNext("/login", next)} className="text-rose hover:underline">Log in</Link>
      </p>
    </form>
  );
}

export function GoogleSignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(finishGoogleSignup, undefined);
  return (
    <form action={action} className="space-y-4">
      <Username value={state?.username} />
      <Terms />
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(forgotPassword, undefined);
  return (
    <form action={action} className="space-y-4">
      {!state?.ok && (
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className="input" />
        </div>
      )}
      <Status state={state} />
      {!state?.ok && <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>}
      <p className="text-center text-sm"><Link href="/login" className="text-rose hover:underline">Back to log in</Link></p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(chooseNewPassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="password">New password</label>
        <input id="password" name="password" type="password" minLength={8} required autoFocus autoComplete="new-password" className="input" />
        <p className="mt-2 text-xs text-muted">At least 8 characters. You&apos;ll be logged out on every device.</p>
      </div>
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Save password"}</button>
    </form>
  );
}

export function VerifyForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(confirmEmailAction, undefined);
  if (state?.ok) return (
    <div className="space-y-4">
      <Status state={state} />
      <Link href="/dashboard" className="btn btn-primary w-full">Go to dashboard</Link>
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Status state={state} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Confirming…" : "Confirm email"}</button>
    </form>
  );
}
