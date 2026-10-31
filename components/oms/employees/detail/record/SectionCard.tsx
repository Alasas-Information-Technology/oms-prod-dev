'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { formatDate } from '@/lib/datetime';
import { cn } from '@/components/ui/utils';

export type SectionCardStatus =
  | 'complete'
  | 'in_progress'
  | 'not_started'
  | 'needs_attention'
  | 'locked'
  | 'not_applicable'
  | 'optional';

export interface SectionCardProps {
  id?: string;
  title: string;
  status?: SectionCardStatus;
  inForceSince?: string | number | Date | null;
  children: React.ReactNode;
  className?: string;
}

const STATUS_CONFIG: Record<
  SectionCardStatus,
  { label: string; className: string }
> = {
  complete: {
    label: 'Complete',
    className: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  },
  in_progress: {
    label: 'In progress',
    className: 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  },
  needs_attention: {
    label: 'Required missing',
    className: 'border-amber-500/20 bg-amber-500/10 text-amber-800 dark:text-amber-400',
  },
  not_started: {
    label: 'Not started',
    className: 'border-border/60 bg-muted/60 text-muted-foreground',
  },
  not_applicable: {
    label: 'Not applicable',
    className: 'border-border/60 bg-muted/60 text-muted-foreground',
  },
  optional: {
    label: 'Optional',
    className: 'border-border/60 bg-muted/40 text-muted-foreground/70',
  },
  locked: {
    label: 'Restricted',
    className: 'border-border/60 bg-muted/80 text-muted-foreground',
  },
};

export function SectionCard({
  id,
  title,
  status = 'complete',
  inForceSince,
  children,
  className,
}: SectionCardProps) {
  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.complete;
  const inForceFormatted = inForceSince ? formatDate(inForceSince) : null;

  return (
    <section
      id={id ? `sec-${id}` : undefined}
      aria-labelledby={id ? `heading-${id}` : undefined}
      className={cn(
        'rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-2xs transition-shadow duration-200 hover:shadow-xs',
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
        <h3
          id={id ? `heading-${id}` : undefined}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {title}
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          {inForceFormatted && (
            <span
              className="inline-flex items-center rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground"
              data-testid="in-force-since-chip"
            >
              In force since {inForceFormatted}
            </span>
          )}

          <span
            className={cn(
              'inline-flex min-h-6 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
              statusCfg.className
            )}
            data-testid="section-status-chip"
          >
            {status === 'locked' && <Lock className="size-3" aria-hidden="true" />}
            {statusCfg.label}
          </span>
        </div>
      </div>

      <div className="text-start">{children}</div>
    </section>
  );
}

