import Link from "next/link";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EXPIRY_OPTIONS } from "@/lib/pastes";
import { RATE_TIERS } from "@/lib/config";
import { PasteEditor } from "@/components/editor/PasteEditor";
import { cloneAction, createPasteAction, loadTemplateAction } from "../(site)/new/actions";

export const dynamic = "force-dynamic";

/** Home is the editor with its settings panel. */
export default async function Home() {
  const user = await getUser();
  const [folders, templates] = user
    ? await Promise.all([
        db.folder.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { name: true } }),
        db.template.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true }, take: 50 }),
      ])
    : [[], []];

  return (
    <div id="new" className="mx-auto w-full max-w-[1320px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <span className="font-medium text-paper">Paste. Share. Earn.</span>{" "}
          {user ? "Turn on “Earn from views” and get paid for every unique view." : <>Free, no account needed. <Link href="/signup" className="text-rose hover:underline">Sign up</Link> to earn up to ${RATE_TIERS[0].cpm.toFixed(2)} per 1,000 views.</>}
        </p>
        <Link href="/switch" className="text-xs text-faint hover:text-paper">Moving from Paster? →</Link>
      </div>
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
    </div>
  );
}
