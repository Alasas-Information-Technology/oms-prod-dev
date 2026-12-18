'use client';

import { Calendar, CalendarCheck, Clock3, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainCardShell, type BrainCardProps } from './BrainCardShell';

const TIMELINE_ICONS = [Zap, Clock3, Calendar, CalendarCheck];

/** Centered timeline-node card layout for hiring Speed options. */
export function TimelineCard({ option, state }: BrainCardProps) {
  const TimelineIcon = TIMELINE_ICONS[state.index % TIMELINE_ICONS.length];

  return (
    <BrainCardShell
      state={state}
      className="flex flex-col items-center justify-center gap-1.5 px-3 py-3.5 text-center"
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative z-20 flex size-9 items-center justify-center rounded-full ring-4 ring-card transition-colors',
          state.selected
            ? 'bg-primary text-secondary ring-primary/15'
            : 'bg-primary-tint text-secondary dark:bg-muted dark:text-foreground',
        )}
      >
        <TimelineIcon className="size-4" />
      </span>
      <span className="relative z-20 text-sm font-semibold text-foreground">{option.label}</span>
      {option.hint && (
        <span className="relative z-20 text-xs text-muted-foreground line-clamp-2">{option.hint}</span>
      )}
      {option.badge}
    </BrainCardShell>
  );
}
