"use client";

import { useId } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import type { DurationStop } from '@/lib/request-flow/types';

interface DurationSliderProps {
  stops: DurationStop[];
  value: number | null;
  onChange: (stop: DurationStop) => void;
}

function getDurationBadgeLabel(months: number, index: number, total: number): string {
  if (index === 0) return 'Min';
  if (index === total - 1) return months >= 24 ? 'Max · 2 yrs' : 'Max';
  if (months === 6) return 'Half yr';
  if (months === 9) return '3 Qtrs';
  if (months === 12) return '1 Year';
  if (months === 18) return '1.5 yrs';
  return `${months} mos`;
}

export function DurationSlider({ stops, value, onChange }: DurationSliderProps) {
  const id = useId();
  const months = stops.filter((stop) => stop.unit === 'MONTH');
  const selected = months.findIndex((stop) => stop.value === value);
  const maxMonths = months[months.length - 1]?.value || 24;

  return (
    <div className="@container space-y-3 " data-testid="duration-slider-block">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold tabular-nums" data-testid="duration-slider-value">
          {months[selected]?.label ?? 'Not set'}
        </p>
      </div>
      {months.length === 0 ? <p role="status">No engagement periods available.</p> : (
        <>
          <RadioGroup aria-label="Engagement period" aria-required className="grid grid-cols-2 gap-2 @[360px]:hidden" value={selected < 0 ? '' : String(value)}
            onValueChange={(choice) => { const stop = months.find((item) => item.value === Number(choice)); if (stop) onChange(stop); }}>
            {months.map((stop) => (
              <label key={stop.value} htmlFor={`${id}-${stop.value}`} className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2.5 text-xs font-medium has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10">
                <RadioGroupItem id={`${id}-${stop.value}`} value={String(stop.value)} />
                <span>{stop.value} mo<span className="sr-only">nths</span></span>
              </label>
            ))}
          </RadioGroup>
          <div className="hidden @[360px]:block space-y-2.5 bg-accent/5 p-3 rounded-2xl border border-accent/20">
            <div
              role="radiogroup"
              aria-label="Engagement period"
              data-testid="radiogroup-duration"
              className="grid grid-cols-3 gap-2 sm:grid-cols-6"
            >
              {months.map((stop, index) => {
                const isSelected = stop.value === value;
                const fillPct = Math.max(12, Math.min(100, Math.round((stop.value / maxMonths) * 100)));
                return (
                  <button
                    key={stop.value}
                    type="button"
                    role="radio"
                    aria-label={stop.label}
                    aria-checked={isSelected}
                    data-testid={`option-card-duration-${stop.value}`}
                    onClick={() => onChange(stop)}
                    className={cn(
                      'flex min-h-11 flex-col justify-between rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                      isSelected
                        ? 'border-accent bg-accent/10 ring-1 ring-accent'
                        : 'border-accent/20 bg-card hover:bg-muted/40',
                    )}
                  >
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {getDurationBadgeLabel(stop.value, index, months.length)}
                    </span>
                    <span className="mt-1 text-sm font-bold tabular-nums text-foreground">
                      {stop.value} <span className="text-xs font-normal text-muted-foreground">mo</span>
                    </span>
                    <span className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span
                        className={cn(
                          'block h-full rounded-full transition-colors',
                          isSelected ? 'bg-accent' : 'bg-accent/70',
                        )}
                        style={{ width: `${fillPct}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
            {/* <input
              type="range"
              min={0}
              max={months.length - 1}
              step={1}
              value={Math.max(selected, 0)}
              onChange={(event) => { const stop = months[event.target.valueAsNumber]; if (stop) onChange(stop); }}
              data-testid="duration-slider"
              aria-label="Engagement period"
              aria-valuetext={months[selected]?.label ?? 'Not set'}
              className="h-6 w-full accent-primary cursor-pointer"
            /> */}
          </div>
        </>
      )}
    </div>
  );
}
