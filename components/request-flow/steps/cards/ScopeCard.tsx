'use client';

import { BriefcaseBusiness } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainCardShell, RadioIndicator, type BrainCardProps } from './BrainCardShell';

/** Card layout for Work Type ("Pick the primary focus") with icon tile and trailing radio dot. */
export function ScopeCard({ option, state }: BrainCardProps) {
  return (
    <BrainCardShell state={state} className="flex items-start justify-between gap-3 p-3.5 text-left">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            state.selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
          )}
        >
          <BriefcaseBusiness className="size-4" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <div className="text-sm font-semibold text-foreground">{option.label}</div>
          {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
          {option.badge && <div className="pt-1">{option.badge}</div>}
        </div>
      </div>
      <RadioIndicator selected={state.selected} />
    </BrainCardShell>
  );
}
