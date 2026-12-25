import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateCodes } from "@/lib/codes";
import { relTime, shortDate } from "@/lib/format";
import { PageHeader } from "@/components/shell/PageHeader";
import { CopyButton } from "@/components/CopyButton";

export const metadata = { title: "Premium codes · Admin" };

async function create(form: FormData) {
  "use server";
  await requireAdmin();
  const count = Math.min(200, Math.max(1, Number(form.get("count")) || 1));
  const days = Math.min(3650, Math.max(1, Number(form.get("days")) || 30));
  const maxUses = Math.min(100000, Math.max(1, Number(form.get("maxUses")) || 1));
  const exp = String(form.get("expiresAt") || "");
  const expiresAt = exp ? new Date(exp) : null;
  const note = String(form.get("note") || "").trim().slice(0, 120) || null;
  const made = await generateCodes({ count, days, maxUses, expiresAt: expiresAt && !isNaN(expiresAt.getTime()) ? expiresAt : null, note });
  revalidatePath("/admin/codes");
  redirect(`/admin/codes?made=${made.length}`);
}

async function remove(id: string) {
  "use server";
  await requireAdmin();
  await db.premiumCode.deleteMany({ where: { id, uses: 0 } });
  revalidatePath("/admin/codes");
}

export default async function AdminCodes({ searchParams }: { searchParams: Promise<{ made?: string }> }) {
  const { made } = await searchParams;
  const codes = await db.premiumCode.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div>
      <PageHeader title="Premium codes" sub="Gift codes that add days of Premium. Users redeem them on their Profile page." />
      {made && <p className="mb-4 text-sm text-ok">Created {made} code{made === "1" ? "" : "s"}.</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <form action={create} className="card h-fit space-y-4 p-5">
          <p className="font-semibold">Generate codes</p>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label" htmlFor="count">How many</label><input id="count" name="count" type="number" min={1} max={200} defaultValue={1} className="input" /></div>
            <div><label className="label" htmlFor="days">Days</label><input id="days" name="days" type="number" min={1} max={3650} defaultValue={30} className="input" /></div>
            <div><label className="label" htmlFor="maxUses">Uses each</label><input id="maxUses" name="maxUses" type="number" min={1} defaultValue={1} className="input" /></div>
          </div>
          <div><label className="label" htmlFor="expiresAt">Expires (optional)</label><input id="expiresAt" name="expiresAt" type="date" className="input" /></div>
          <div><label className="label" htmlFor="note">Note (optional)</label><input id="note" name="note" maxLength={120} className="input" placeholder="Giveaway on Discord" /></div>
          <button className="btn btn-primary">Generate</button>
        </form>

        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-line"><th className="px-4 py-3 font-medium">Code</th><th className="px-4 font-medium">Days</th><th className="px-4 font-medium">Used</th><th className="px-4 font-medium">Expires</th><th className="px-4" /></tr></thead>
            <tbody>
              {codes.map((c) => (
                <tr key={c.id} className="border-t border-line first:border-t-0">
                  <td className="px-4 py-2.5">
                    <span className="font-mono">{c.code}</span>
                    <span className="block text-xs text-muted">{c.note ?? ""} {relTime(c.createdAt)}</span>
                  </td>
                  <td className="px-4 font-mono">{c.days}</td>
                  <td className="px-4 font-mono">{c.uses}/{c.maxUses}</td>
                  <td className="px-4 text-xs text-muted">{c.expiresAt ? shortDate(c.expiresAt) : "Never"}</td>
                  <td className="px-4">
                    <div className="flex justify-end gap-1">
                      <CopyButton text={c.code} className="btn btn-ghost btn-xs" />
                      {c.uses === 0 && <form action={remove.bind(null, c.id)}><button className="btn btn-ghost btn-xs">Delete</button></form>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!codes.length && <p className="p-8 text-center text-sm text-muted">No codes yet.</p>}
        </div>
      </div>
    </div>
  );
}
