"use client";

import { useId } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { DurationStop } from '@/lib/request-flow/types';

interface DurationSliderProps {
  stops: DurationStop[];
  value: number | null;
  onChange: (stop: DurationStop) => void;
}

export function DurationSlider({ stops, value, onChange }: DurationSliderProps) {
  const id = useId();
  const months = stops.filter((stop) => stop.unit === 'MONTH');
  const selected = months.findIndex((stop) => stop.value === value);

  return (
    <div className="@container space-y-3" data-testid="duration-slider-block">
      <p className="text-sm font-semibold tabular-nums" data-testid="duration-slider-value">
        {months[selected]?.label ?? 'Not set'}
      </p>
      {months.length === 0 ? <p role="status">No engagement periods available.</p> : (
        <>
          <RadioGroup aria-label="Engagement period" aria-required className="grid grid-cols-4 gap-1 @[360px]:hidden" value={selected < 0 ? '' : String(value)}
            onValueChange={(choice) => { const stop = months.find((item) => item.value === Number(choice)); if (stop) onChange(stop); }}>
            {months.map((stop) => (
              <label key={stop.value} htmlFor={`${id}-${stop.value}`} className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-md border text-xs has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted">
                <RadioGroupItem id={`${id}-${stop.value}`} value={String(stop.value)} />
                <span>{stop.value} mo<span className="sr-only">nths</span></span>
              </label>
            ))}
          </RadioGroup>
          <div className="hidden @[360px]:block">
            <input type="range" min={0} max={months.length - 1} step={1} value={Math.max(selected, 0)}
              onChange={(event) => { const stop = months[event.target.valueAsNumber]; if (stop) onChange(stop); }}
              data-testid="duration-slider" aria-label="Engagement period"
              aria-valuetext={months[selected]?.label ?? 'Not set'} className="h-11 w-full accent-primary" />
            <div className="grid auto-cols-fr grid-flow-col text-center text-xs text-muted-foreground">
              {months.map((stop) => (
                <button key={stop.value} type="button" className="min-h-11 rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring" aria-label={stop.label} aria-pressed={stop.value === value} onClick={() => onChange(stop)}>
                  {stop.value}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
