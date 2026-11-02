'use client';

import * as React from 'react';
import { AlertCircle, Gauge, Info, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type { SectionEnvelope } from './types';
import { TodayTag } from './TodayTag';

export interface EfficiencyCardProps {
  envelope?: SectionEnvelope | null;
  isAsOf?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function EfficiencyCard({
  envelope,
  isAsOf = false,
  onRetry,
  className,
}: EfficiencyCardProps) {
  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="efficiency-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="efficiency-card-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="efficiency-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Efficiency
            </h3>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="h-8 min-h-[32px] px-2.5 text-xs font-semibold gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
        <div className="mt-3 text-xs text-muted-foreground space-y-1">
          <p>Unable to load efficiency tracking at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground/70 tabular-nums">
              Reference: {envelope.requestId}
            </p>
          )}
        </div>
      </section>
    );
  }

  // NOT_CONNECTED (Default state per DV0 audit & spec D4): contains NO digits, NO fake charts
  return (
    <section
      aria-labelledby="efficiency-card-title"
      className={cn(
        'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
        className
      )}
      data-testid="efficiency-card"
    >
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2">
          <Gauge className="size-4 text-primary shrink-0" aria-hidden="true" />
          <h3
            id="efficiency-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Efficiency
          </h3>
          {isAsOf && <TodayTag />}
        </div>
        <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
          Not connected
        </Badge>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-muted/40 p-3.5 text-xs text-muted-foreground">
        <Info className="size-4 text-muted-foreground/70 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          {envelope.reason ||
            'Efficiency tracking is not connected to this tenant. Operational velocity and punctuality models must be configured before metrics appear here.'}
        </p>
      </div>
    </section>
  );
}

