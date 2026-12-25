/** Page title, subtitle and a divider, the same on every page. */
export function PageHeader({ title, sub, actions }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="pb-8 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.65rem]">{title}</h1>
          {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="divider mt-6" />
    </div>
  );
}

/** Standard page width. */
export function Page({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto w-full px-4 pb-20 pt-10 sm:px-8 sm:pt-12 ${narrow ? "max-w-3xl" : "max-w-[1320px]"}`}>{children}</div>;
}
