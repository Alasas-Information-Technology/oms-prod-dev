'use client';

import type React from 'react';
import { cn } from '@/lib/utils';

interface BrainSectionProps {
  step: number;
  title: string;
  statusLabel: string;
  completed?: boolean;
  highlighted?: boolean;
  bodyClassName?: string;
  children: React.ReactNode;
}

/** Always-visible Step 2 section card so anchors stay reachable and errors stay visible. */
export function BrainSection({
  step,
  title,
  statusLabel,
  completed = false,
  highlighted = false,
  bodyClassName,
  children,
}: BrainSectionProps) {
  return (
    <section
      aria-labelledby={`brain-section-${step}`}
      className={cn(
        'w-full overflow-hidden rounded-2xl border bg-surface',
        highlighted ? 'border-primary/75' : 'border-border',
      )}
    >
      <div
        className={cn(
          'flex w-full min-w-0 items-center justify-between gap-2 border-b p-3.5 sm:p-4 lg:p-5',
          highlighted ? 'bg-primary/10 border-primary/75' : 'bg-surface/40 border-border',
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
              completed
                ? 'bg-primary text-secondary ring-2 ring-primary/25'
                : 'border border-border bg-muted text-muted-foreground',
            )}
          >
            {step}
          </span>
          <h2 id={`brain-section-${step}`} className="truncate font-medium text-sm">
            {title}
          </h2>
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
          {statusLabel}
        </span>
      </div>

      <div
        className={cn(
          'flex w-full flex-col gap-6 divide-y divide-border/60 p-3.5 sm:p-4 lg:p-5 [&>section:not(:first-child)]:pt-5',
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}
