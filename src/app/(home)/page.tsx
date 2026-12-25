import Link from "next/link";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EXPIRY_OPTIONS } from "@/lib/pastes";
import { RATE_TIERS } from "@/lib/config";
import { PasteEditor } from "@/components/editor/PasteEditor";
import { cloneAction, createPasteAction, loadTemplateAction } from "../(site)/new/actions";

export const dynamic = "force-dynamic";

/** Home is the editor. Everything else lives one click away in the top bar and help menu. */
export default async function Home() {
  const user = await getUser();
  const [folders, templates] = user
    ? await Promise.all([
        db.folder.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { name: true } }),
        db.template.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true }, take: 50 }),
      ])
    : [[], []];

  return (
    <div id="new" className="mx-auto w-full max-w-[1190px] px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
      <PasteEditor
        mode="create"
        action={createPasteAction}
        cloneAction={cloneAction}
        loadTemplateAction={loadTemplateAction}
        loggedIn={!!user}
        folders={folders.map((f) => f.name)}
        templates={templates}
        expiryOptions={EXPIRY_OPTIONS.map(({ id, label }) => ({ id, label }))}
      />
      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-faint">
        {user ? (
          <Link href="/dashboard" className="hover:text-paper">Turn on Earning to get paid for every unique view →</Link>
        ) : (
          <Link href="/signup" className="hover:text-paper">Sign up to earn up to ${RATE_TIERS[0].cpm.toFixed(2)} per 1,000 views →</Link>
        )}
        <Link href="/switch" className="hover:text-paper">Moving from Paster?</Link>
      </p>
    </div>
  );
}
