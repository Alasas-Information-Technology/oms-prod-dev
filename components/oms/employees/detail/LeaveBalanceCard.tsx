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
      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-3">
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
              <div key={plan.planName} className="grid min-w-0 content-between justify-items-center gap-3 rounded-xl bg-muted/35 px-2 py-3 text-center">
                <span className="wrap-anywhere text-xs font-semibold text-foreground">{plan.planName}</span>
                <div
                  role="progressbar"
                  aria-label={`${plan.planName} balance`}
                  aria-valuenow={pct}
                  aria-valuetext={`${plan.available} of ${plan.entitled} ${plan.unit} left`}
                  className="grid size-20 shrink-0 place-items-center rounded-full p-1.5"
                  style={{ background: `conic-gradient(${pct > 25 ? 'var(--primary)' : 'var(--color-amber-500)'} ${pct}%, var(--border) 0)` }}
                >
                  <div className="grid size-full min-w-0 content-center rounded-full bg-card px-0.5 leading-none text-foreground">
                    <div className="tabular-nums">
                      <span className="text-base font-semibold">{plan.available}</span>
                      <span className="text-[10px] text-muted-foreground"> / <span>{plan.entitled}</span></span>
                    </div>
                    <span className="mt-1 text-[10px] text-muted-foreground">{plan.unit} left</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Upcoming Booking (next 30 days) */}
      <div className="mt-4 border-t border-border/40 pt-3 text-xs">
        <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">
          Upcoming leave (next 30 days)
        </p>

        {nextBooking ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <span className="font-medium text-foreground">
                {formatDate(nextBooking.from)} – {formatDate(nextBooking.to)}
              </span>
              <span className="text-muted-foreground font-mono text-[11px] tabular-nums">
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

