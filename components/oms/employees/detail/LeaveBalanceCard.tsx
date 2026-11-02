'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  ChevronRight,
  Info,
  Palmtree,
  RefreshCw,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type {
  SectionEnvelope,
  LeaveSummaryData,
  LeaveBalancePlan,
  UpcomingLeaveBooking,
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
  employeeId,
  isAsOf = false,
  onRetry,
  className,
}: LeaveBalanceCardProps) {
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
              className="h-8 min-h-[32px] px-2.5 text-xs font-semibold gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
        <div className="mt-3 text-xs text-muted-foreground space-y-1">
          <p>Unable to load leave balances at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground/70 tabular-nums">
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
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-muted/40 p-3.5 text-xs text-muted-foreground">
          <Info className="size-4 text-muted-foreground/70 shrink-0 mt-0.5" aria-hidden="true" />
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

  return (
    <section
      aria-labelledby="leave-card-title"
      className={cn(
        'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
        className
      )}
      data-testid="leave-card"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2">
          <Palmtree className="size-4 text-primary shrink-0" aria-hidden="true" />
          <h3
            id="leave-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            Leave balance
          </h3>
          {isAsOf && <TodayTag />}
        </div>

        <Link
          href="/app/leave"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2 p-1 -m-1"
          aria-label="Open leave workspace"
        >
          <span>Open leave</span>
          <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>

      {/* Plan Balances */}
      <div className="mt-4 space-y-3.5">
        {balances.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            No active leave plans assigned.
          </p>
        ) : (
          balances.map((plan) => {
            const pct =
              plan.entitled > 0
                ? Math.min(Math.max((plan.available / plan.entitled) * 100, 0), 100)
                : 0;

            return (
              <div key={plan.planName} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    {plan.planName}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-foreground">
                    <span className="font-bold">{plan.available}</span> of{' '}
                    <span className="font-bold">{plan.entitled}</span> {plan.unit} left
                  </span>
                </div>

                {/* Visual Progress Bar (text is always present) */}
                <div
                  role="progressbar"
                  aria-label={`${plan.planName} balance`}
                  aria-valuenow={plan.available}
                  aria-valuemin={0}
                  aria-valuemax={plan.entitled}
                  className="h-2 w-full overflow-hidden rounded-full bg-muted/60"
                >
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      pct > 25 ? 'bg-primary' : 'bg-amber-500'
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Upcoming Booking (next 30 days) */}
      <div className="mt-4 border-t border-border/40 pt-3 text-xs">
        <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/75 mb-1.5">
          Upcoming leave (next 30 days)
        </p>

        {nextBooking ? (
          <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="size-3.5 text-muted-foreground/70 shrink-0" aria-hidden="true" />
              <span className="font-medium text-foreground">
                {formatDate(nextBooking.from)} – {formatDate(nextBooking.to)}
              </span>
              <span className="text-muted-foreground/70 font-mono text-[11px] tabular-nums">
                ({nextBooking.days} {nextBooking.days === 1 ? 'day' : 'days'})
              </span>
            </div>

            <Badge variant="outline" className="text-[10px] font-semibold">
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

