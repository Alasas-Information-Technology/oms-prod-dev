'use client';

import * as React from 'react';
import {
  AlertCircle,
  Archive,
  CalendarClock,
  Clock,
  RotateCcw,
  X,
} from 'lucide-react';
import type { HeaderArchived, HeaderVersion, ScheduledChange } from './types';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { formatDate, formatDateTime } from '@/lib/datetime';

export interface EmployeeDetailBannersProps {
  version?: HeaderVersion | null;
  archived?: HeaderArchived | null;
  scheduledChanges?: ScheduledChange[];
  canRollback?: boolean;
  onReturnToCurrent?: () => void;
  onReinstate?: () => void;
  onCancelScheduledChange?: (changeId: string) => void;
}

export function EmployeeDetailBanners({
  version,
  archived,
  scheduledChanges = [],
  canRollback = false,
  onReturnToCurrent,
  onReinstate,
  onCancelScheduledChange,
}: EmployeeDetailBannersProps) {
  const isAsOf = version ? !version.isCurrent : false;
  const hasScheduled = scheduledChanges && scheduledChanges.length > 0;

  if (!isAsOf && !archived && !hasScheduled) {
    return null;
  }

  return (
    <div className="flex w-full flex-col gap-3">
      {/* 1. As-Of Version Banner */}
      {isAsOf && version && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/80 bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:border-sky-800/80 dark:bg-sky-950/40 dark:text-sky-200"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="size-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <p className="font-medium text-xs sm:text-sm">
              Viewing version <span className="font-mono font-bold tabular-nums">{version.viewing}</span>. Read-only.
            </p>
          </div>

          {onReturnToCurrent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReturnToCurrent}
              className="h-8 border-sky-300 bg-white hover:bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900/60 dark:text-sky-100 text-xs shadow-2xs"
            >
              <RotateCcw className="size-3 me-1.5" />
              Return to current version
            </Button>
          )}
        </div>
      )}

      {/* 2. Archived Banner */}
      {archived && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Archive className="size-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-xs sm:text-sm">
                Archived on {formatDate(archived.on)}. This record is read-only.
              </p>
              {archived.reason && (
                <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">
                  Reason: {archived.reason}
                </p>
              )}
            </div>
          </div>

          {canRollback && onReinstate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReinstate}
              className="h-8 border-amber-300 bg-white hover:bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-900/60 dark:text-amber-100 text-xs shadow-2xs"
            >
              <RotateCcw className="size-3 me-1.5" />
              Reinstate
            </Button>
          )}
        </div>
      )}

      {/* 3. Scheduled Changes Chips */}
      {hasScheduled && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-xs font-medium text-muted-foreground me-1 flex items-center gap-1.5">
            <CalendarClock className="size-3.5 text-primary" aria-hidden="true" />
            Scheduled changes:
          </span>

          {scheduledChanges.map((change) => {
            const formattedDate = formatDate(change.effectiveFrom);
            return (
              <Popover key={change.id}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 hover:bg-primary/10 px-3 py-1 text-xs font-medium text-foreground transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span>
                      {change.sectionLabel || 'Section'} changes on {formattedDate}
                    </span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-80 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-sm text-foreground">
                      {change.sectionLabel || 'Scheduled change'}
                    </h4>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formattedDate}
                    </span>
                  </div>

                  <p className="mt-2 text-muted-foreground leading-relaxed">
                    {change.summary || 'A change is scheduled to take effect.'}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                    <span className="text-[11px] text-muted-foreground">
                      Effective: {formatDate(change.effectiveFrom)}
                    </span>
                    {onCancelScheduledChange && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onCancelScheduledChange(change.id)}
                        className="h-7 text-xs text-destructive hover:bg-destructive/10"
                      >
                        <X className="size-3 me-1" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            );
          })}
        </div>
      )}
    </div>
  );
}

