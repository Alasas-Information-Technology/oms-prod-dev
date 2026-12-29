'use client';

import { Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainCardShell, type BrainCardProps } from './BrainCardShell';

/** Centered timeline-node card layout for hiring Speed options. */
export function TimelineCard({ option, state }: BrainCardProps) {
  return (
    <BrainCardShell
      state={state}
      className="relative z-10 flex flex-col items-center justify-center gap-1.5 px-3 py-3.5 text-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 items-center justify-center rounded-full border transition-colors',
          state.selected ? 'border-primary bg-primary text-secondary' : 'border-border bg-muted text-muted-foreground',
        )}
      >
        <Timer className="size-4" />
      </span>
      <span className="text-sm font-semibold text-foreground">{option.label}</span>
      {option.hint && <span className="text-xs text-muted-foreground line-clamp-2">{option.hint}</span>}
      {option.badge}
    </BrainCardShell>
  );
}
