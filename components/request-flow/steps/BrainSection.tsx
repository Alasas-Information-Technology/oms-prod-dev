'use client';

import type React from 'react';
import { cn } from '@/lib/utils';

interface BrainSectionProps {
  step: number;
  title: string;
  statusLabel: string;
  idPrefix?: string;
  bgHighliteClass?: string;
  completed?: boolean;
  borderHighliteClass?: string;
  bodyClassName?: string;
  headerVariant?: 'default' | 'dark';
  statusBadgeClassName?: string;
  children: React.ReactNode;
}

/** Always-visible numbered section card used across Brain and Budget steps. */
export function BrainSection({
  step,
  title,
  statusLabel,
  idPrefix = 'brain-section',
  bgHighliteClass,
  completed = false,
  borderHighliteClass,
  bodyClassName,
  headerVariant = 'default',
  statusBadgeClassName,
  children,
}: BrainSectionProps) {
  const isDarkHeader = headerVariant === 'dark';
  const headingId = `${idPrefix}-${step}`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'w-full overflow-hidden rounded-2xl border bg-surface group border-border',
        borderHighliteClass,
      )}
    >
      <div
        className={cn(
          'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 border-b border-border p-3.5 sm:p-4 lg:p-5',
          isDarkHeader && 'bg-secondary border-secondary text-white dark:border-border',
          bgHighliteClass,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
              completed
                ? 'bg-primary text-secondary ring-2 ring-primary/25'
                : isDarkHeader
                  ? 'border border-white/25 bg-white/10 text-white'
                  : 'border border-border bg-muted text-muted-foreground',
            )}
          >
            {step}
          </span>
          <h2
            id={headingId}
            className={cn('truncate font-medium text-sm', isDarkHeader && 'text-white')}
          >
            {title}
          </h2>
        </div>
        <span
          className={cn(
            'shrink-0 text-xs font-medium tabular-nums',
            isDarkHeader ? 'text-white/85' : 'text-muted-foreground',
            statusBadgeClassName,
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div
        className={cn(
          'flex w-full flex-col gap-5 divide-y divide-border/60 p-3.5 sm:p-4 lg:p-5 [&>section:not(:first-child)]:pt-5',
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}
