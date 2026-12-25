import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/shell/PageHeader";
import { RealtimeFeed } from "@/components/RealtimeFeed";

export const metadata = { title: "Realtime" };

export default async function RealtimePage() {
  await requireUser();
  return (
    <div>
      <PageHeader title="Realtime" sub="Who's reading your pastes right now, and what each view earned. Views are counted once per IP per paste every 24 hours." />
      <RealtimeFeed />
    </div>
  );
}
