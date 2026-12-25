import { TopBar } from "@/components/shell/TopBar";
import { SiteFooter } from "@/components/SiteFooter";

/** Home is the editor and nothing else, like a good pastebin should be. */
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
