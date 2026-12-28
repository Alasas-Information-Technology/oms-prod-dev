'use client';

import { BrainCardShell, RadioIndicator, type BrainCardProps } from './BrainCardShell';

/** Card layout for Level options with title, hint, and trailing radio dot. */
export function LevelCard({ option, state }: BrainCardProps) {
  return (
    <BrainCardShell state={state} className="flex items-start justify-between gap-3 p-3.5 text-left">
      <div className="min-w-0 space-y-0.5">
        <div className="text-sm font-semibold text-foreground">{option.label}</div>
        {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
        {option.badge && <div className="pt-1">{option.badge}</div>}
      </div>
      <RadioIndicator selected={state.selected} />
    </BrainCardShell>
  );
}
