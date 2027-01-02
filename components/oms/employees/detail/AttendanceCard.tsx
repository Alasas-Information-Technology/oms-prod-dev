'use client';

import { AlertCircle, Clock, Info, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type { SectionEnvelope } from './types';
import { TodayTag } from './TodayTag';

export interface AttendanceCardProps {
  envelope?: SectionEnvelope | null;
  isAsOf?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function AttendanceCard({
  envelope,
  isAsOf = false,
  onRetry,
  className,
}: AttendanceCardProps) {
  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="attendance-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="attendance-card-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="attendance-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Attendance
            </h3>
          </div>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="min-h-11 px-3 text-xs font-semibold gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
        <div className="mt-3 text-xs text-muted-foreground space-y-1">
          <p>Unable to load attendance status at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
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
      aria-labelledby="attendance-card-title"
      className={cn(
        'flex flex-col rounded-2xl border border-dashed border-border/90 bg-muted/20 p-5',
        className
      )}
      data-testid="attendance-card"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary dark:bg-secondary-light/15 dark:text-secondary-light">
            <Clock className="size-4" aria-hidden="true" />
          </span>
          <h3
            id="attendance-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Attendance
          </h3>
          {isAsOf && <TodayTag />}
        </div>
        <Badge variant="outline" className="border-border bg-card text-[11px] font-medium text-muted-foreground">
          Not connected
        </Badge>
      </div>

      <div className="mt-3.5 flex items-start gap-2.5 text-sm text-muted-foreground">
        <Info className="size-4 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          {envelope.reason ||
            'Attendance data source is not connected. An administrator must connect a biometric punch or time clock integration before records appear here.'}
        </p>
      </div>
    </section>
  );
}

