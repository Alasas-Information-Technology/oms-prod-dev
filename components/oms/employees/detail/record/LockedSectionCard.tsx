'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/components/ui/utils';

export interface LockedSectionCardProps {
  title: string;
  reason?: string;
  className?: string;
}

export function LockedSectionCard({
  title,
  reason = 'You do not have permission to view this section.',
  className,
}: LockedSectionCardProps) {
  return (
    <section
      aria-label={`Restricted section: ${title}`}
      className={cn(
        'rounded-2xl border border-border/70 bg-card p-5 sm:p-6 shadow-2xs',
        className
      )}
      data-testid="locked-section-card"
    >
      <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-3.5">
        <h3 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h3>

        <span
          className="inline-flex min-h-6 items-center gap-1 rounded-full border border-border/60 bg-muted/80 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
          data-testid="section-status-chip"
        >
          <Lock className="size-3 text-muted-foreground/80" aria-hidden="true" />
          Restricted
        </span>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 text-start">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          {reason}
        </p>
      </div>
    </section>
  );
}

