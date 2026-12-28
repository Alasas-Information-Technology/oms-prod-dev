'use client';

import Link from 'next/link';
import * as React from 'react';
import { AlertCircle, CalendarDays, ChevronDown, ChevronRight, Info, Palmtree, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type {
  SectionEnvelope,
  LeaveSummaryData,
} from './types';
import { formatDate } from '@/lib/datetime';
import { TodayTag } from './TodayTag';

export interface LeaveBalanceCardProps {
  envelope?: SectionEnvelope<LeaveSummaryData> | null;
  employeeId: string;
  isAsOf?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function LeaveBalanceCard({
  envelope,
  isAsOf = false,
  onRetry,
  className,
}: LeaveBalanceCardProps) {
  const [showAll, setShowAll] = React.useState(false);
  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and card-level retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="leave-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="leave-card-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="leave-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Leave balance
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
          <p>Unable to load leave balances at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Reference: {envelope.requestId}
            </p>
          )}
        </div>
      </section>
    );
  }

  // TASK 2: NOT_CONNECTED section renders human reason sentence
  if (envelope.status === 'NOT_CONNECTED') {
    return (
      <section
        aria-labelledby="leave-card-title"
        className={cn(
          'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
          className
        )}
        data-testid="leave-card-not-connected"
      >
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <Palmtree className="size-4 text-primary shrink-0" aria-hidden="true" />
            <h3
              id="leave-card-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Leave balance
            </h3>
          </div>
          <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
            Not connected
          </Badge>
        </div>
        <div className="mt-4 flex items-start gap-2.5 text-sm text-muted-foreground">
          <Info className="size-4 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {envelope.reason ||
              'Leave balances are not connected. The leave requests service has not yet been enabled.'}
          </p>
        </div>
      </section>
    );
  }

  // OK State
  const data = envelope.data;
  const balances = data?.balances || [];
  const upcoming = data?.upcoming || [];
  const nextBooking = upcoming[0];
  const COLLAPSED_COUNT = 3;
  const visibleBalances = showAll ? balances : balances.slice(0, COLLAPSED_COUNT);
  const hiddenCount = balances.length - visibleBalances.length;

  return (
    <section
      aria-labelledby="leave-card-title"
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-5',
        className
      )}
      data-testid="leave-card"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-dark dark:text-primary">
            <Palmtree className="size-4" aria-hidden="true" />
          </span>
          <h3
            id="leave-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Leave balance
          </h3>
          {isAsOf && <TodayTag />}
        </div>

        <Link
          href="/app/me/leave"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary-dark dark:text-primary hover:bg-primary/8"
          aria-label="Open leave workspace"
        >
          <span>Open leave</span>
          <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>

      {/* Stacked utilization legend */}
      {balances.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-xs bg-primary" aria-hidden="true" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-xs bg-amber-500" aria-hidden="true" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-xs bg-secondary/45 dark:bg-secondary-light/45" aria-hidden="true" />
            Used
          </span>
        </div>
      )}

      {/* Plan Balances: crisp horizontal stacked bar charts */}
      <div className="mt-3 space-y-3">
        {balances.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            No active leave plans assigned.
          </p>
        ) : (
          visibleBalances.map((plan) => {
            const total = plan.entitled > 0 ? plan.entitled : 1;
            const availPct = Math.min(Math.max((plan.available / total) * 100, 0), 100);
            const pendingPct = Math.min(Math.max((plan.pending / total) * 100, 0), 100 - availPct);
            const usedPct = Math.min(Math.max((plan.used / total) * 100, 0), 100 - availPct - pendingPct);
            const isLow = availPct <= 25 && plan.entitled > 0;

            return (
              <div
                key={plan.planName}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors',
                  isLow
                    ? 'border-amber-500/30 bg-amber-500/6'
                    : 'border-border/60 bg-muted/25'
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 break-words text-xs font-semibold text-foreground">
                    {plan.planName}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums">
                    <span className={cn('text-base font-bold', isLow ? 'text-amber-700 dark:text-amber-300' : 'text-foreground')}>
                      {plan.available}
                    </span>{' '}
                    <span className="text-muted-foreground">
                      of {plan.entitled} {plan.unit} left
                    </span>
                  </span>
                </div>

                {/* Stacked Bar Chart */}
                <div
                  role="progressbar"
                  aria-label={`${plan.planName} balance`}
                  aria-valuenow={Math.round(availPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={`${plan.available} of ${plan.entitled} ${plan.unit} left`}
                  className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-border/60"
                >
                  {availPct > 0 && (
                    <div
                      className={cn('h-full transition-all', isLow ? 'bg-amber-500' : 'bg-primary')}
                      style={{ width: `${availPct}%` }}
                    />
                  )}
                  {pendingPct > 0 && (
                    <div
                      className="h-full bg-amber-500/80 transition-all"
                      style={{ width: `${pendingPct}%` }}
                    />
                  )}
                  {usedPct > 0 && (
                    <div
                      className="h-full bg-secondary/45 dark:bg-secondary-light/45 transition-all"
                      style={{ width: `${usedPct}%` }}
                    />
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                  <span>Used: <strong className="font-semibold text-foreground">{plan.used}</strong></span>
                  {plan.pending > 0 && (
                    <span>Pending: <strong className="font-semibold text-amber-700 dark:text-amber-300">{plan.pending}</strong></span>
                  )}
                  <span>Entitled: <strong className="font-semibold text-foreground">{plan.entitled}</strong></span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {balances.length > COLLAPSED_COUNT && (
        <div className="mt-2 flex justify-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAll((value) => !value)}
            aria-expanded={showAll}
            className="min-h-11 gap-1.5 px-3 text-xs font-semibold text-primary-dark dark:text-primary hover:bg-primary/8 rounded-xl"
          >
            <span>
              {showAll
                ? 'Show fewer balances'
                : `Show all ${balances.length} balances`}
            </span>
            <ChevronDown
              className={cn('size-3.5 transition-transform', showAll && 'rotate-180')}
              aria-hidden="true"
            />
          </Button>
        </div>
      )}

      {/* Upcoming Booking (next 30 days) */}
      <div className="mt-4 border-t border-border/40 pt-3 text-xs">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">
          Upcoming leave (next 30 days)
        </p>

        {nextBooking ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary-tint/60 dark:bg-primary/10 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="size-4 text-primary-dark dark:text-primary shrink-0" aria-hidden="true" />
              <span className="font-semibold text-foreground">
                {formatDate(nextBooking.from)} – {formatDate(nextBooking.to)}
              </span>
              <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
                ({nextBooking.days} {nextBooking.days === 1 ? 'day' : 'days'})
              </span>
            </div>

            <Badge variant="outline" className="border-primary/30 bg-card text-[11px] font-semibold text-foreground">
              {nextBooking.statusLabel}
            </Badge>
          </div>
        ) : (
          <p className="text-muted-foreground text-xs italic">
            No leave booked in the next 30 days
          </p>
        )}
      </div>
    </section>
  );
}

