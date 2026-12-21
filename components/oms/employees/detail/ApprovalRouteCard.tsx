'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, GitBranch, Info, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/components/ui/utils';
import type {
  SectionEnvelope,
  ApprovalRouteData,
  ApprovalRoute,
  ApprovalStep,
} from './types';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import { TodayTag } from './TodayTag';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { photoUrl } from '@/lib/employee-documents/photo';

export interface ApprovalRouteCardProps {
  envelope?: SectionEnvelope<ApprovalRouteData> | null;
  employeeId: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  onRetry?: () => void;
  className?: string;
}

export function ApprovalRouteCard({
  envelope,
  employeeId,
  canEdit = false,
  isAsOf = false,
  onRetry,
  className,
}: ApprovalRouteCardProps) {
  const [selectedRouteIndex, setSelectedRouteIndex] = React.useState(0);

  // TASK 6: FORBIDDEN section renders nothing (card absent)
  if (!envelope || envelope.status === 'FORBIDDEN') {
    return null;
  }

  // TASK 6: ERROR section renders error card with requestId and card-level retry
  if (envelope.status === 'ERROR') {
    return (
      <section
        aria-labelledby="approval-route-title"
        className={cn(
          'flex flex-col rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-2xs',
          className
        )}
        data-testid="approval-route-error"
      >
        <div className="flex items-center justify-between border-b border-destructive/20 pb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive shrink-0" aria-hidden="true" />
            <h3
              id="approval-route-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Approval route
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
          <p>Unable to load approval route at this time.</p>
          {envelope.requestId && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Reference: {envelope.requestId}
            </p>
          )}
        </div>
      </section>
    );
  }

  // TASK 4: NOT_CONNECTED section renders human reason sentence
  if (envelope.status === 'NOT_CONNECTED') {
    return (
      <section
        aria-labelledby="approval-route-title"
        className={cn(
          'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
          className
        )}
        data-testid="approval-route-not-connected"
      >
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <h3
              id="approval-route-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Approval route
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
              'The approval route is not yet connected to this employee record.'}
          </p>
        </div>
      </section>
    );
  }

  // OK State
  const routes = envelope.data?.routes || [];

  if (routes.length === 0) {
    return (
      <section
        aria-labelledby="approval-route-title"
        className={cn(
          'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
          className
        )}
      >
        <h3
          id="approval-route-title"
          className="text-sm font-bold tracking-tight text-foreground"
        >
          Approval route
        </h3>
        <p className="mt-3 text-xs text-muted-foreground">
          No approval routes are currently mapped for this position.
        </p>
      </section>
    );
  }

  const activeRoute = routes[selectedRouteIndex] || routes[0];

  return (
    <section
      aria-labelledby="approval-route-title"
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-5',
        className
      )}
      data-testid="approval-route-card"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-border/50 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-dark dark:bg-accent/20 dark:text-accent">
            <GitBranch className="size-4" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3
              id="approval-route-title"
              className="text-sm font-bold tracking-tight text-foreground"
            >
              Approval route
            </h3>
            {isAsOf && <TodayTag />}
            <span className="text-xs text-muted-foreground font-normal">
              ({activeRoute.scopeLabel || activeRoute.processLabel})
            </span>
          </div>
        </div>

        {/* Multi-route segmented control */}
        {routes.length > 1 && (
          <div
            role="tablist"
            aria-label="Approval route selection"
            className="flex items-center rounded-xl border border-border/70 bg-muted/60 p-0.5 text-xs font-medium"
          >
            {routes.map((route, idx) => {
              const isSelected = idx === selectedRouteIndex;
              return (
                <button
                  key={route.processLabel + idx}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedRouteIndex(idx)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent/40',
                    isSelected
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {route.scopeLabel || route.processLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Connected Vertical Stepper */}
      <ol
        aria-label={`Approval steps for ${activeRoute.scopeLabel || activeRoute.processLabel}`}
        className="mt-4 space-y-0"
      >
        {activeRoute.steps.map((step, index) => {
          const isNoApprover = step.state === 'NO_APPROVER';
          const isLast = index === activeRoute.steps.length - 1;

          return (
            <li key={step.order || index} className="relative flex gap-3 pb-4 last:pb-0">
              {/* Vertical connector rail */}
              {!isLast && (
                <span
                  className="absolute start-[11px] top-6 bottom-0 w-px bg-accent/30 dark:bg-accent/40"
                  aria-hidden="true"
                />
              )}

              {/* Step Node */}
              <span
                className={cn(
                  'relative mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ring-4 ring-card',
                  isNoApprover
                    ? 'bg-amber-500/18 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200 border border-amber-500/40'
                    : 'bg-accent/15 text-accent-dark dark:bg-accent/25 dark:text-accent border border-accent/35'
                )}
              >
                {step.order}
              </span>

              <div
                className={cn(
                  'min-w-0 flex-1 rounded-xl border p-3 text-xs',
                  isNoApprover
                    ? 'border-amber-500/35 bg-amber-500/8'
                    : 'border-border/60 bg-muted/20'
                )}
              >
                {/* Step header: Role & Condition */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {step.roleLabel}
                  </span>
                  <span className="text-[11px] text-muted-foreground italic font-normal text-end">
                    {step.conditionText}
                  </span>
                </div>

                {/* Step Approver Details or NO_APPROVER warning */}
                <div className="mt-2">
                  {isNoApprover ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-amber-900 dark:text-amber-200">
                      <div className="flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="size-3.5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
                        <span>{step.note || 'No approver set'}</span>
                      </div>
                      {canEdit && !isAsOf && (
                        <Link
                          scroll={false} href={employeeFixLink(employeeId, 'reportingManager')}
                          className="font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 hover:text-amber-950 p-1 -m-1"
                        >
                          Assign approver
                        </Link>
                      )}
                    </div>
                  ) : step.approver ? (
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-7 shrink-0">
                        <AvatarImage
                          src={photoUrl(
                            {
                              id: step.approver.employeeId,
                              photoVersion: (step.approver as any).photoVersion,
                            },
                            64
                          )}
                          alt={step.approver.displayName}
                          className="size-full object-cover"
                        />
                        <AvatarFallback className="bg-secondary/10 text-secondary dark:bg-secondary-light/15 dark:text-secondary-light text-[11px] font-mono font-semibold">
                          {step.approver.initials || 'EM'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        {step.approver.canOpen ? (
                          <Link
                            href={`/app/employees/${encodeURIComponent(step.approver.employeeId)}`}
                            className="font-semibold text-foreground hover:text-primary-dark dark:hover:text-primary hover:underline underline-offset-2 block truncate"
                          >
                            {step.approver.displayName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-foreground block truncate">
                            {step.approver.displayName}
                          </span>
                        )}
                        <span className="text-[11px] text-muted-foreground block truncate">
                          {step.approver.designation}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-muted-foreground italic">
                      Pending resolution
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Footnote */}
      <p className="mt-4 pt-3 border-t border-border/40 text-[11px] text-muted-foreground leading-relaxed">
        Based on today’s reporting lines. A request keeps the route it started with.
      </p>
    </section>
  );
}

