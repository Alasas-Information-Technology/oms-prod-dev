'use client';

import * as React from 'react';
import {
  AlertCircle,
  Archive,
  CalendarClock,
  Clock,
  Loader2,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatDateTime } from '@/lib/datetime';

export interface EmployeeDetailBannersProps {
  version?: HeaderVersion | null;
  archived?: HeaderArchived | null;
  scheduledChanges?: ScheduledChange[];
  canEdit?: boolean;
  canRollback?: boolean;
  onReturnToCurrent?: () => void;
  onReinstate?: () => void;
  onConfirmReinstate?: (reason?: string) => Promise<void> | void;
  onCancelScheduledChange?: (change: ScheduledChange) => Promise<void> | void;
}

export function EmployeeDetailBanners({
  version,
  archived,
  scheduledChanges = [],
  canEdit = true,
  canRollback = false,
  onReturnToCurrent,
  onReinstate,
  onConfirmReinstate,
  onCancelScheduledChange,
}: EmployeeDetailBannersProps) {
  const isAsOf = version ? !version.isCurrent : false;
  const hasScheduled = scheduledChanges && scheduledChanges.length > 0;

  // Reinstate Confirmation Dialog state
  const [reinstateDialogOpen, setReinstateDialogOpen] = React.useState(false);
  const [reinstateReason, setReinstateReason] = React.useState('');
  const [reinstating, setReinstating] = React.useState(false);

  // Cancelling scheduled change state
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  const handleExecuteReinstate = async () => {
    if (!onConfirmReinstate) return;
    setReinstating(true);
    try {
      await onConfirmReinstate(reinstateReason.trim() || undefined);
      setReinstateDialogOpen(false);
      setReinstateReason('');
    } finally {
      setReinstating(false);
    }
  };

  const handleExecuteCancelChange = async (change: ScheduledChange) => {
    if (!onCancelScheduledChange) return;
    setCancellingId(change.id);
    try {
      await onCancelScheduledChange(change);
    } finally {
      setCancellingId(null);
    }
  };

  if (!isAsOf && !archived && !hasScheduled) {
    return null;
  }

  return (
    <div className="flex w-full flex-col gap-3" data-testid="employee-detail-banners">
      {/* 1. As-Of Version Banner (TASK 2) */}
      {isAsOf && version && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/80 bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:border-sky-800/80 dark:bg-sky-950/40 dark:text-sky-200"
          data-testid="as-of-version-banner"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="size-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <p className="font-medium text-xs sm:text-sm">
              Viewing version <span className="font-mono font-bold tabular-nums">{version.viewing}</span>
              {version.asOfDateTime ? (
                <> as it was on <span className="font-semibold">{formatDateTime(version.asOfDateTime)}</span></>
              ) : null}
              . Read-only.
            </p>
          </div>

          {onReturnToCurrent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReturnToCurrent}
              className="h-8 border-sky-300 bg-white hover:bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900/60 dark:text-sky-100 text-xs shadow-2xs font-semibold"
              data-testid="return-to-current-btn"
            >
              <RotateCcw className="size-3 me-1.5" aria-hidden="true" />
              Return to current version
            </Button>
          )}
        </div>
      )}

      {/* 2. Archived Banner (TASK 4) */}
      {archived && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          data-testid="archived-record-banner"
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

          {/* Reinstate button (EMPLOYEE_ROLLBACK only) */}
          {canRollback && (onConfirmReinstate || onReinstate) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (onConfirmReinstate) {
                  setReinstateDialogOpen(true);
                } else if (onReinstate) {
                  onReinstate();
                }
              }}
              className="h-8 border-amber-300 bg-white hover:bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-900/60 dark:text-amber-100 text-xs shadow-2xs font-semibold"
              data-testid="reinstate-record-btn"
            >
              <RotateCcw className="size-3 me-1.5" aria-hidden="true" />
              Reinstate
            </Button>
          )}
        </div>
      )}

      {/* 3. Scheduled Changes Chips (TASK 3) */}
      {hasScheduled && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5" data-testid="scheduled-changes-container">
          <span className="text-xs font-medium text-muted-foreground me-1 flex items-center gap-1.5">
            <CalendarClock className="size-3.5 text-primary" aria-hidden="true" />
            Scheduled changes:
          </span>

          {scheduledChanges.map((change) => {
            const formattedDate = formatDate(change.effectiveFrom);
            const isCancelling = cancellingId === change.id;

            return (
              <Popover key={change.id}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 hover:bg-primary/10 px-3 py-1 text-xs font-medium text-foreground transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
                    data-testid={`scheduled-change-chip-${change.id}`}
                  >
                    <span>
                      {change.sectionLabel || 'Section'} changes on {formattedDate}
                    </span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-80 p-4 text-xs" data-testid={`scheduled-change-popover-${change.id}`}>
                  <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-2">
                    <h4 className="font-semibold text-sm text-foreground">
                      {change.sectionLabel || 'Scheduled change'}
                    </h4>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formattedDate}
                    </span>
                  </div>

                  <p className="mt-2.5 text-muted-foreground leading-relaxed">
                    {change.summary || 'A change is scheduled to take effect.'}
                  </p>

                  {change.scheduledBy && (
                    <p className="mt-2 text-[11px] text-muted-foreground/80">
                      Scheduled by: <span className="font-medium text-foreground">{change.scheduledBy}</span>
                    </p>
                  )}

                  <div className="mt-3.5 flex items-center justify-between border-t border-border/60 pt-2.5">
                    <span className="text-[11px] text-muted-foreground">
                      Effective: {formatDate(change.effectiveFrom)}
                    </span>
                    {canEdit && !isAsOf && onCancelScheduledChange && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isCancelling}
                        onClick={() => handleExecuteCancelChange(change)}
                        className="h-7 text-xs text-destructive hover:bg-destructive/10 px-2 font-medium"
                        data-testid={`cancel-scheduled-change-${change.id}`}
                      >
                        {isCancelling ? (
                          <Loader2 className="size-3 animate-spin me-1" aria-hidden="true" />
                        ) : (
                          <X className="size-3 me-1" aria-hidden="true" />
                        )}
                        Cancel change
                      </Button>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            );
          })}
        </div>
      )}

      {/* Reinstate Confirmation Dialog (HV10 / TASK 4) */}
      <Dialog open={reinstateDialogOpen} onOpenChange={setReinstateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reinstate employee record</DialogTitle>
            <DialogDescription>
              Reinstating this employee will restore their active status and re-enable record editing.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label htmlFor="reinstate-reason-input" className="text-xs font-medium text-foreground">
              Reason for reinstatement <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <input
              id="reinstate-reason-input"
              type="text"
              value={reinstateReason}
              onChange={(e) => setReinstateReason(e.target.value)}
              placeholder="e.g. Return from sabbatical, contractual renewal"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              disabled={reinstating}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReinstateDialogOpen(false)}
              disabled={reinstating}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExecuteReinstate}
              disabled={reinstating}
              className="gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              data-testid="confirm-reinstate-button"
            >
              {reinstating && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
              Reinstate employee
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
