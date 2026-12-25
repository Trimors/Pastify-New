import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata = { title: "Report abuse" };

const REASONS = ["Malware or phishing", "Illegal content", "Copyright", "Personal information", "Spam", "Other"];

async function submit(form: FormData) {
  "use server";
  const ip = await clientIp();
  if (!(await rateLimit(`report:${ip}`, 10, 3600))) redirect("/report?sent=limit");
  const raw = String(form.get("slug") || "").trim();
  const slug = raw.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "").split(/[/?#]/)[0];
  const reason = String(form.get("reason") || "");
  if (!slug || !REASONS.includes(reason)) redirect("/report?sent=invalid");
  await db.report.create({
    data: {
      kind: "PASTE",
      slug: slug.slice(0, 32),
      reason,
      details: String(form.get("details") || "").slice(0, 2000) || null,
      reporterEmail: String(form.get("email") || "").slice(0, 200) || null,
    },
  });
  redirect("/report?sent=1");
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ slug?: string; kind?: string; sent?: string }> }) {
  const { slug, kind, sent } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-10 sm:px-8 sm:pt-12">
      <PageHeader title="Report abuse" sub="We review every report. Content that breaks the policy is removed and creators lose earnings from it." />
      {sent === "1" ? (
        <p className="card p-6 text-ok">Report sent. Thank you.</p>
      ) : (
        <form action={submit} className="card space-y-4 p-6">
          {sent === "limit" && <p className="text-sm text-bad">Too many reports. Try again later.</p>}
          {sent === "invalid" && <p className="text-sm text-bad">Add the link and pick a reason.</p>}
          <input type="hidden" name="kind" value={kind ?? ""} />
          <div>
            <label className="label" htmlFor="slug">Link or ID</label>
            <input id="slug" name="slug" defaultValue={slug} required className="input font-mono text-sm" />
          </div>
          <div>
            <label className="label" htmlFor="reason">Reason</label>
            <select id="reason" name="reason" className="input" required>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="details">Details</label>
            <textarea id="details" name="details" rows={4} maxLength={2000} className="input resize-none" />
          </div>
          <div>
            <label className="label" htmlFor="email">Your email (optional)</label>
            <input id="email" name="email" type="email" className="input" />
          </div>
          <button className="btn btn-primary w-full">Send report</button>
        </form>
      )}
    </div>
  );
}
