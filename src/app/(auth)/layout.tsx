import { TopBar } from "@/components/shell/TopBar";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-16 sm:pt-24">
        <div className="card w-full max-w-sm p-6">{children}</div>
      </main>
    </div>
  );
}
