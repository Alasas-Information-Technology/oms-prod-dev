'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronRight,
  ListTodo,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/components/ui/utils';
import type {
  ProfileCompletenessSummary,
  MissingGapItem,
  DetailTabKey,
} from './types';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';

export interface ToDoCardProps {
  completeness: ProfileCompletenessSummary;
  employeeId: string;
  canEdit?: boolean;
  isAsOf?: boolean;
  onNavigateTab?: (tab: DetailTabKey) => void;
  onOpenDocumentAdd?: (typeCode: string) => void;
  className?: string;
}

export function ToDoCard({
  completeness,
  employeeId,
  canEdit = false,
  isAsOf = false,
  onOpenDocumentAdd,
  className,
}: ToDoCardProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const {
    percentage,
    completedCount,
    totalCount,
    missingItems,
  } = completeness;

  const isComplete = missingItems.length === 0 || percentage === 100;


  // Group all missing items by section for the modal dialog
  const gapsBySection = React.useMemo(() => {
    const map = new Map<string, { sectionKey: string; items: MissingGapItem[] }>();
    for (const item of missingItems) {
      const existing = map.get(item.sectionTitle) || {
        sectionKey: item.sectionKey,
        items: [],
      };
      existing.items.push(item);
      map.set(item.sectionTitle, existing);
    }
    return map;
  }, [missingItems]);
  const next = missingItems.slice(0, 5);
  const nextSections = Array.from(new Set(next.map(item => item.sectionTitle)));

  const ringColor = isComplete
    ? 'var(--success)'
    : percentage >= 60
      ? 'var(--primary)'
      : 'var(--warning)';

  const summaryTint = isComplete
    ? 'bg-emerald-500/10 border-emerald-500/25'
    : percentage >= 60
      ? 'bg-primary-tint/70 dark:bg-primary/10 border-primary/25'
      : 'bg-amber-500/10 border-amber-500/25';

  return (
    <section
      aria-labelledby="todo-card-title"
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-5',
        className
      )}
      data-testid="todo-card"
    >
      {/* Header with Title */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-dark dark:text-primary">
            <ListTodo className="size-4" aria-hidden="true" />
          </span>
          <h3
            id="todo-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            To do
          </h3>
        </div>

        {!isComplete && (
          <Badge tone="neutral" className="gap-1 tabular-nums bg-amber-500/12 text-amber-900 dark:text-amber-200 border border-amber-500/25">
            <span>{missingItems.length}</span>
            {missingItems.length === 1 ? 'missing field' : 'missing fields'}
          </Badge>
        )}
      </div>

      {/* Completeness Ring Chart Summary Strip */}
      {!isComplete && (
        <div className={cn('flex items-center gap-4 rounded-xl border p-3.5', summaryTint)}>
          <div
            role="progressbar"
            aria-label="Profile completeness"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="grid size-16 shrink-0 place-items-center rounded-full p-1.5"
            style={{
              background: `conic-gradient(${ringColor} ${Math.min(Math.max(percentage, 0), 100)}%, color-mix(in srgb, var(--border) 80%, transparent) 0)`,
            }}
          >
            <div className="grid size-full place-items-center rounded-full bg-card text-xs font-bold tabular-nums text-foreground">
              {percentage}%
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground">
              {completedCount} of {totalCount} sections complete
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
              Finish the items below to bring this employee record to full compliance.
            </p>
          </div>
        </div>
      )}

      {/* Complete State */}
      {isComplete ? (
        <div
          className="mt-1 flex flex-col items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-6 text-center"
          data-testid="todo-complete-state"
        >
          <div className="flex size-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-foreground">
            This record is complete
          </p>
          <p className="text-xs text-muted-foreground max-w-xs">
            All {totalCount} sections and required identity details have been captured.
          </p>
        </div>
      ) : (
        <>
          {/* Next 5 Gaps List */}
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">
              Next to complete
            </p>

            <ul
              aria-label="Pending details to complete"
              className="space-y-3 text-xs"
            >
              {nextSections.map(title => (
                <li key={title} className="min-w-0">
                  <h4 className="mb-1 inline-flex items-center rounded-md bg-secondary/8 dark:bg-secondary-light/12 px-2 py-0.5 text-[11px] font-semibold text-secondary dark:text-secondary-light">
                    {title}
                  </h4>
                  <ul className="divide-y divide-border/40">
                    {next.filter(item => item.sectionTitle === title).map(gap => (
                      <li key={gap.fieldKey} className="flex min-h-11 items-center justify-between gap-3">
                        <span className="min-w-0 break-words font-medium text-foreground">{gap.label}</span>
                        {canEdit && !isAsOf && employeeId ? (
                          onOpenDocumentAdd && (gap.sectionKey === 'documents' || gap.fieldKey === 'identityCard' || gap.fieldKey === 'passport') ? (
                            <Button variant="link" size="sm"
                              type="button"
                              onClick={() => {
                                const targetType = gap.fieldKey === 'passport' || gap.label.toLowerCase().includes('passport') ? 'PASSPORT' : 'EMIRATES_ID';
                                onOpenDocumentAdd(targetType);
                              }}
                              className="inline-flex min-h-11 min-w-11 items-center justify-end shrink-0 font-semibold text-primary-dark dark:text-primary hover:underline underline-offset-2 text-xs p-1 -m-1"
                              aria-label={`${gap.actionWord} ${gap.label}`}
                            >
                              {gap.actionWord}
                            </Button>
                          ) : (
                            <Link
                              scroll={false} href={employeeFixLink(employeeId, {
                                fieldKey: gap.fieldKey,
                                sectionKey: gap.sectionKey,
                              })}
                              className="inline-flex min-h-11 min-w-11 items-center justify-end shrink-0 font-semibold text-primary-dark dark:text-primary hover:underline underline-offset-2 text-xs p-1 -m-1"
                              aria-label={`${gap.actionWord} ${gap.label}`}
                            >
                              {gap.actionWord}
                            </Link>
                          )
                        ) : (
                          <span className="shrink-0 text-xs text-muted-foreground italic">
                            Pending
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>

            {/* See All Missing Details Action */}
            {missingItems.length > 5 && (
              <div className="mt-3 pt-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                  className="min-h-11 w-full rounded-xl text-xs font-semibold text-primary-dark dark:text-primary hover:bg-primary/8 justify-between px-3"
                >
                  <span>
                    See all <span className="tabular-nums font-bold">{missingItems.length}</span> missing details
                  </span>
                  <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Dialog with Every Gap Grouped by Section */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-2xl max-h-[min(80dvh,45rem)] flex flex-col p-0 gap-0 overflow-hidden"
          data-testid="missing-details-dialog"
        >
          <DialogHeader className="px-4 py-4 pe-14 sm:px-6 sm:pe-14 border-b border-border/60 shrink-0">
            <DialogTitle className="text-base font-bold text-foreground">
              Missing details ({missingItems.length})
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              {completedCount} of {totalCount} sections complete · {missingItems.length} details missing across the employee record.
            </DialogDescription>
          </DialogHeader>

          {/* Grouped Missing List */}
          <div className="min-h-0 flex-1 overscroll-contain overflow-auto p-4 sm:p-6 space-y-5">
            {Array.from(gapsBySection.entries()).map(([sectionTitle, group]) => (
              <div
                key={sectionTitle}
                className="rounded-xl border border-border/70 bg-card p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <h4 className="text-xs font-bold text-foreground uppercase tracking-wide">
                    {sectionTitle}
                  </h4>
                  <Badge variant="outline" className="text-[11px] font-mono tabular-nums">
                    {group.items.length} item{group.items.length === 1 ? '' : 's'}
                  </Badge>
                </div>

                <ul className="grid gap-x-6 text-xs @min-[640px]:grid-cols-2 @min-[1040px]:grid-cols-3">
                  {group.items.map((gap) => (
                    <li
                      key={gap.fieldKey}
                      data-testid="missing-gap-row"
                      className="flex min-h-11 min-w-0 items-center gap-3 border-b border-border/40 py-1"
                    >
                      <span className="font-medium text-foreground">
                        {gap.label}
                      </span>

                      {canEdit && !isAsOf && employeeId ? (
                        onOpenDocumentAdd && (gap.sectionKey === 'documents' || gap.fieldKey === 'identityCard' || gap.fieldKey === 'passport') ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDialogOpen(false);
                              const targetType = gap.fieldKey === 'passport' || gap.label.toLowerCase().includes('passport') ? 'PASSPORT' : 'EMIRATES_ID';
                              onOpenDocumentAdd(targetType);
                            }}
                            className="font-semibold text-secondary dark:text-primary hover:underline underline-offset-2 text-xs"
                            aria-label={`${gap.actionWord} ${gap.label}`}
                          >
                            {gap.actionWord}
                          </button>
                        ) : (
                          <Link
                            scroll={false} href={employeeFixLink(employeeId, {
                              fieldKey: gap.fieldKey,
                              sectionKey: gap.sectionKey,
                            })}
                            onClick={() => setDialogOpen(false)}
                            className="font-semibold text-secondary dark:text-primary hover:underline underline-offset-2 text-xs"
                            aria-label={`${gap.actionWord} ${gap.label}`}
                          >
                            {gap.actionWord}
                          </Link>
                        )
                      ) : (
                        <span className="text-muted-foreground italic">
                          Missing
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

