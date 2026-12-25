import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { payRace, raceState } from "@/lib/race";
import { shortDate } from "@/lib/format";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Races · Admin" };

async function createRace(form: FormData) {
  "use server";
  await requireAdmin();
  const title = String(form.get("title") || "").trim().slice(0, 80);
  const description = String(form.get("description") || "").trim().slice(0, 500) || null;
  const startsAt = new Date(String(form.get("startsAt")));
  const endsAt = new Date(String(form.get("endsAt")));
  const prizes = String(form.get("prizes") || "")
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((x) => Math.round(Number(x.replace(/^\$/, "")) * 100))
    .filter((c) => Number.isFinite(c) && c > 0)
    .slice(0, 100);
  if (!title || isNaN(startsAt.getTime()) || isNaN(endsAt.getTime()) || endsAt <= startsAt || !prizes.length) {
    redirect("/admin/races?e=Fill in a title, valid start and end, and at least one prize.");
  }
  await db.race.create({ data: { title, description, startsAt, endsAt, prizes } });
  revalidatePath("/admin/races");
  redirect("/admin/races");
}

async function pay(id: string) {
  "use server";
  await requireAdmin();
  try {
    await payRace(id);
  } catch (e) {
    redirect(`/admin/races?e=${encodeURIComponent(e instanceof Error ? e.message : "Payout failed.")}`);
  }
  revalidatePath("/admin/races");
}

async function remove(id: string) {
  "use server";
  await requireAdmin();
  await db.race.deleteMany({ where: { id, startsAt: { gt: new Date() } } });
  revalidatePath("/admin/races");
}

export default async function AdminRaces({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const races = await db.race.findMany({ orderBy: { startsAt: "desc" }, take: 50 });
  const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  const now = new Date();
  return (
    <div>
      <PageHeader title="Races" sub="Creator races: the top earners in the window win prizes, added to their balance when you pay them." />
      {e && <p className="mb-4 rounded-lg border border-bad/30 bg-bad/10 p-3 text-sm text-bad">{e}</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <form action={createRace} className="card h-fit space-y-4 p-5">
          <p className="font-semibold">New race</p>
          <div>
            <label className="label" htmlFor="title">Title</label>
            <input id="title" name="title" required maxLength={80} className="input" placeholder="December race" />
          </div>
          <div>
            <label className="label" htmlFor="description">Description (optional)</label>
            <textarea id="description" name="description" rows={2} maxLength={500} className="input resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="startsAt">Starts</label>
              <input id="startsAt" name="startsAt" type="datetime-local" required defaultValue={iso(now)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="endsAt">Ends</label>
              <input id="endsAt" name="endsAt" type="datetime-local" required defaultValue={iso(new Date(now.getTime() + 30 * 864e5))} className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="prizes">Prizes in USD, first place first</label>
            <input id="prizes" name="prizes" required className="input font-mono text-sm" placeholder="500, 300, 200, 100, 50" />
          </div>
          <button className="btn btn-primary">Create race</button>
        </form>

        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-line"><th className="px-4 py-3 font-medium">Race</th><th className="px-4 font-medium">Window</th><th className="px-4 font-medium">Pool</th><th className="px-4" /></tr></thead>
            <tbody>
              {races.map((r) => {
                const st = raceState(r);
                return (
                  <tr key={r.id} className="border-t border-line first:border-t-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.title}</p>
                      <p className="text-xs text-muted">{st === "live" ? "Live" : st === "upcoming" ? "Upcoming" : r.paidAt ? "Paid" : "Finished, unpaid"}</p>
                    </td>
                    <td className="px-4 text-xs text-muted">{shortDate(r.startsAt)} → {shortDate(r.endsAt)}</td>
                    <td className="px-4 font-mono">${(r.prizes.reduce((a, b) => a + b, 0) / 100).toLocaleString()}</td>
                    <td className="px-4 text-right">
                      {st === "finished" && !r.paidAt && (
                        <form action={pay.bind(null, r.id)}><button className="btn btn-primary btn-sm">Pay prizes</button></form>
                      )}
                      {st === "upcoming" && (
                        <form action={remove.bind(null, r.id)}><button className="btn btn-ghost btn-sm">Delete</button></form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!races.length && <p className="p-8 text-center text-sm text-muted">No races yet.</p>}
        </div>
      </div>
    </div>
  );
}
