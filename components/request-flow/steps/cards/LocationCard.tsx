'use client';

import { Building2, Globe2, MapPin, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainCardShell, type BrainCardProps } from './BrainCardShell';

const LOCATION_ICONS = [Building2, Globe2, MapPin, Sparkles];

/** Compact icon-tile card layout for deployment Location options. */
export function LocationCard({ option, state }: BrainCardProps) {
  const LocationIcon = LOCATION_ICONS[state.index % LOCATION_ICONS.length];

  return (
    <BrainCardShell state={state} className="flex items-center gap-2.5 px-3 py-2.5 text-left">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          state.selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
        )}
      >
        <LocationIcon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-foreground">{option.label}</div>
        {option.hint && <div className="truncate text-xs text-muted-foreground">{option.hint}</div>}
        {option.badge}
      </div>
    </BrainCardShell>
  );
}
