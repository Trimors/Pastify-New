import Link from "next/link";
import { getUser } from "@/lib/auth";
import { isPremium } from "@/lib/premium";
import { Mark } from "../Logo";
import { Icon } from "../Icon";
import { HelpMenu } from "./HelpMenu";

/** Thin app bar: mark / account and settings on the left, Premium and help on the right. */
export async function TopBar() {
  const user = await getUser();
  const premium = isPremium(user);
  const name = user?.displayName || user?.username;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-sm">
      <div className="flex h-[60px] items-center gap-3 px-4 sm:px-8">
        <Link href="/" aria-label="Pastify home" className="shrink-0">
          <Mark size={26} />
        </Link>
        <span className="h-5 w-px rotate-[20deg] bg-line-strong" aria-hidden />
        {user ? (
          <div className="flex min-w-0 items-center gap-2">
            <Link href="/profile" className="flex min-w-0 items-center gap-2 rounded-md px-1 py-1 hover:bg-surface-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient text-xs font-bold text-white">
                {(name ?? "?")[0].toUpperCase()}
              </span>
              <span className="truncate text-sm font-medium">{name}</span>
            </Link>
            <Link href="/dashboard/settings" aria-label="Settings" className="text-faint hover:text-paper">
              <Icon name="gear" size={14} />
            </Link>
          </div>
        ) : (
          <Link href="/login" className="flex items-center gap-2 rounded-md px-1 py-1 text-sm font-medium hover:bg-surface-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-surface-3 text-faint">
              <Icon name="users" size={13} />
            </span>
            Sign in
          </Link>
        )}

        <div className="ml-auto flex items-center gap-2">
          {user && (
            <Link href="/dashboard" className="hidden rounded-md px-2.5 py-1.5 text-sm text-muted hover:bg-surface-2 hover:text-paper sm:inline-flex">
              Dashboard
            </Link>
          )}
          {premium ? (
            <span className="pill text-rose">
              <Icon name="diamond" size={13} /> Premium
            </span>
          ) : (
            <Link href="/premium" className="pill hover:border-rose/60">
              <Icon name="diamond" size={13} className="text-rose" /> Get Ad-Free
            </Link>
          )}
          <HelpMenu />
        </div>
      </div>
    </header>
  );
}
