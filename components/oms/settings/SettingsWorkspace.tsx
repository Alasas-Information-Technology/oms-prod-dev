import type { ReactNode } from "react";

export const settingsWorkspaceClass = "flex w-full min-w-0 flex-col gap-6 p-4 sm:p-6 lg:p-8";
export const settingsColumnsClass = "grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_clamp(18rem,18%,26rem)]";
export const settingsToolbarClass = "flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5";

export function SettingsHeading({ title, description, action }: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function SettingsSummary({ title, rows }: {
  title: string;
  rows: { label: string; value: ReactNode; icon: ReactNode }[];
}) {
  return (
    <aside aria-label={title} className="min-w-0 xl:sticky xl:top-5">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <dl className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map(({ label, value, icon }) => (
          <div key={label} className="flex items-center gap-3 px-4 py-3.5 text-sm">
            <dt className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary/10 text-foreground [&_svg]:size-4">{icon}</span>
              {label}
            </dt>
            <dd className="ml-auto shrink-0 text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
