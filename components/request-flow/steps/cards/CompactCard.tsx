'use client';

import { Workflow } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainCardShell, type BrainCardProps } from './BrainCardShell';

/** Compact inline card layout for Situation options. */
export function CompactCard({ option, state }: BrainCardProps) {
  return (
    <BrainCardShell state={state} className="flex items-center gap-2.5 px-3 py-2.5 text-left">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-md',
          state.selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
        )}
      >
        <Workflow className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <span className="text-xs font-semibold text-foreground">{option.label}</span>
        {option.hint && <span className="ml-1.5 text-xs text-muted-foreground">· {option.hint}</span>}
        {option.badge && <div className="mt-1">{option.badge}</div>}
      </div>
    </BrainCardShell>
  );
}
