"use client";

import React, { useMemo, useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { DurationStop } from '@/lib/request-flow/types';

interface DurationSliderProps {
  stops: DurationStop[];
  value: number | null;
  unit: 'WEEK' | 'MONTH' | null;
  onChange: (stop: DurationStop) => void;
}

const TICK_STOPS: Array<{ value: number; unit: 'WEEK' | 'MONTH'; short: string }> = [
  { value: 1, unit: 'WEEK', short: '1 wk' },
  { value: 1, unit: 'MONTH', short: '1 mo' },
  { value: 6, unit: 'MONTH', short: '6 mo' },
  { value: 12, unit: 'MONTH', short: '12 mo' },
  { value: 24, unit: 'MONTH', short: '24 mo' },
  { value: 60, unit: 'MONTH', short: '60 mo' },
];

export function DurationSlider({
  stops,
  value,
  unit,
  onChange,
}: DurationSliderProps) {
  const [typeItOpen, setTypeItOpen] = useState(false);
  const [rawQty, setRawQty] = useState('');
  const [rawUnit, setRawUnit] = useState<'WEEK' | 'MONTH'>(unit ?? 'MONTH');
  const [snapMessage, setSnapMessage] = useState<string | null>(null);

  const selectedIndex = useMemo(() => {
    if (value == null || !unit) return -1;
    return stops.findIndex((s) => s.value === value && s.unit === unit);
  }, [stops, value, unit]);

  const currentStop = selectedIndex >= 0 ? stops[selectedIndex] : null;
  const maxIndex = Math.max(0, stops.length - 1);

  function handleSliderChange(vals: number[]) {
    const idx = vals[0];
    if (idx != null && stops[idx]) {
      setSnapMessage(null);
      onChange(stops[idx]);
    }
  }

  function handleApplyTyped() {
    const parsed = Number(rawQty);
    if (!Number.isFinite(parsed) || parsed <= 0 || stops.length === 0) return;

    const targetMonths = rawUnit === 'WEEK' ? (parsed * 12) / 52 : parsed;
    let best = stops[0];
    let bestDiff = Math.abs(best.months - targetMonths);
    for (const s of stops) {
      const diff = Math.abs(s.months - targetMonths);
      if (diff < bestDiff) {
        best = s;
        bestDiff = diff;
      }
    }

    const exactMatch = best.unit === rawUnit && best.value === parsed;
    setSnapMessage(
      exactMatch
        ? null
        : `Snapped ${parsed} ${rawUnit === 'WEEK' ? (parsed === 1 ? 'week' : 'weeks') : (parsed === 1 ? 'month' : 'months')} to the nearest stop: ${best.label}.`,
    );
    onChange(best);
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5" data-testid="duration-slider-block">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            data-testid="duration-slider-value"
            className="inline-flex min-h-8 items-center rounded-md bg-primary/10 px-3 py-1 text-sm font-semibold text-primary tabular-nums"
          >
            {currentStop ? currentStop.label : 'Not set'}
          </span>
        </div>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="min-h-11 px-2 text-xs"
          data-testid="duration-type-it-toggle"
          onClick={() => {
            setTypeItOpen((prev) => !prev);
            if (currentStop) {
              setRawQty(String(currentStop.value));
              setRawUnit(currentStop.unit);
            }
          }}
        >
          {typeItOpen ? 'Hide exact entry' : 'Type it'}
        </Button>
      </div>

      <div className="px-1 pt-2 pb-1">
        <Slider
          min={0}
          max={maxIndex}
          step={1}
          value={[selectedIndex >= 0 ? selectedIndex : 0]}
          onValueChange={handleSliderChange}
          aria-label="How long is it needed"
          aria-valuetext={currentStop ? currentStop.label : 'Not set'}
          data-testid="duration-slider"
          className="min-h-11 [&_[data-slot=slider-thumb]]:size-5"
        />
        <div className="relative mt-1 h-11 text-[11px] text-muted-foreground tabular-nums">
          {TICK_STOPS.map((tick) => {
            const idx = stops.findIndex((s) => s.value === tick.value && s.unit === tick.unit);
            if (idx < 0) return null;
            const pct = maxIndex > 0 ? (idx / maxIndex) * 100 : 0;
            const transform =
              idx === 0
                ? 'translateX(0)'
                : idx === maxIndex
                  ? 'translateX(-100%)'
                  : 'translateX(-50%)';
            return (
              <button
                key={`${tick.value}-${tick.unit}`}
                type="button"
                style={{ left: `${pct}%`, transform }}
                onClick={() => {
                  setSnapMessage(null);
                  onChange(stops[idx]);
                }}
                className="absolute top-0 min-h-11 px-1 whitespace-nowrap hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                {tick.short}
              </button>
            );
          })}
        </div>
      </div>

      {typeItOpen && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3" data-testid="duration-type-it-box">
          <Input
            type="number"
            min={1}
            max={60}
            value={rawQty}
            onChange={(e) => setRawQty(e.target.value)}
            aria-label="Duration amount"
            data-testid="duration-type-it-input"
            placeholder="e.g. 15"
            className="h-11 w-28 tabular-nums"
          />
          <Select value={rawUnit} onValueChange={(v) => setRawUnit(v as 'WEEK' | 'MONTH')}>
            <SelectTrigger className="h-11 w-32" aria-label="Duration unit" data-testid="duration-type-it-unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="WEEK" className="min-h-11">Weeks</SelectItem>
              <SelectItem value="MONTH" className="min-h-11">Months</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="secondary"
            className="min-h-11"
            data-testid="duration-type-it-apply"
            onClick={handleApplyTyped}
          >
            Set duration
          </Button>
          {snapMessage && (
            <p role="status" className="w-full text-xs text-muted-foreground" data-testid="duration-snap-message">
              {snapMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
