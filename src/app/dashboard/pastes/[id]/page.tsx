import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EXPIRY_OPTIONS } from "@/lib/pastes";
import { PasteEditor } from "@/components/editor/PasteEditor";
import { cloneAction, loadTemplateAction, updatePasteAction } from "@/app/(site)/new/actions";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Edit paste" };

export default async function EditPastePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const p = await db.paste.findFirst({ where: { id, userId: user.id }, include: { folder: true } });
  if (!p) notFound();
  const [folders, templates] = await Promise.all([
    db.folder.findMany({ where: { userId: user.id }, select: { name: true } }),
    db.template.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, select: { id: true, title: true }, take: 50 }),
  ]);
  return (
    <div>
      <PageHeader title="Edit paste" sub={<Link href={`/${p.slug}`} className="font-mono text-rose hover:underline">/{p.slug}</Link>} />
      {p.status === "REMOVED" && <p className="mb-4 rounded-lg border border-bad/30 bg-bad/10 p-3 text-sm text-bad">This paste was removed by moderation and is not visible to others.</p>}
      <PasteEditor
        mode="edit"
        action={updatePasteAction.bind(null, p.id)}
        cloneAction={cloneAction}
        loadTemplateAction={loadTemplateAction}
        templates={templates}
        loggedIn
        folders={folders.map((f) => f.name)}
        expiryOptions={EXPIRY_OPTIONS.map(({ id, label }) => ({ id, label }))}
        initial={{
          title: p.title,
          filename: p.filename ?? "",
          language: p.language,
          content: p.content,
          format: p.format === "rich" ? "rich" : "code",
          description: p.description ?? "",
          tags: p.tags.join(", "),
          visibility: p.visibility,
          earning: p.earning,
          burnAfterRead: p.burnAfterRead,
          folder: p.folder?.name ?? "",
          hasPassword: !!p.passwordHash,
        }}
      />
    </div>
  );
}
