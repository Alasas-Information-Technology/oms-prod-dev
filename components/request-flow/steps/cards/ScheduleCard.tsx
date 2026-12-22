'use client';

import { cn } from '@/lib/utils';
import { BrainCardShell, type BrainCardProps } from './BrainCardShell';

/** Card layout for Working Hours options with an intensity bar meter. */
export function ScheduleCard({ option, state }: BrainCardProps) {
  const activeBars = Math.max(2, Math.min(8, (state.index + 1) * 2));

  return (
    <BrainCardShell state={state} className="flex items-center justify-between gap-3 px-4 py-3 text-left">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold text-foreground">{option.label}</span>
          {option.badge}
        </div>
        {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, barIdx) => (
          <span
            key={barIdx}
            className={cn(
              'h-4 w-1 rounded-full transition-colors',
              barIdx < activeBars ? (state.selected ? 'bg-primary' : 'bg-primary/50') : 'bg-border',
            )}
          />
        ))}
      </div>
    </BrainCardShell>
  );
}
