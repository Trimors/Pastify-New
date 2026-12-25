import Link from "next/link";
import { getUser } from "@/lib/auth";
import { Mark } from "../Logo";
import { HelpMenu } from "./HelpMenu";
import { AccountMenu, NavLinks } from "./NavLinks";

/** App bar: logo and name, page links in the centre, help and account on the right. */
export async function TopBar() {
  const user = await getUser();
  const name = user?.displayName || user?.username || "";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[60px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="Pastify home" className="flex items-center gap-2.5 justify-self-start">
          <Mark size={24} />
          <span className="text-[15px] font-semibold tracking-tight">Pastify</span>
        </Link>
        <NavLinks />
        <div className="flex items-center gap-2 justify-self-end">
          <HelpMenu />
          {!user && (
            <>
              <Link href="/login" className="hidden px-2 text-sm text-muted hover:text-paper sm:inline">Log in</Link>
              <span className="hidden sm:inline-flex"><Link href="/signup" className="btn btn-secondary btn-sm">Sign up</Link></span>
            </>
          )}
          <AccountMenu user={user ? { name } : null} admin={user?.role === "ADMIN"} />
        </div>
      </div>
    </header>
  );
}
