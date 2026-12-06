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
  onNavigateTab,
  onOpenDocumentAdd,
  className,
}: ToDoCardProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const {
    percentage,
    completedCount,
    totalCount,
    remainingCount,
    missingItems,
  } = completeness;

  const isComplete = missingItems.length === 0 || percentage === 100;
  const next5Gaps = missingItems.slice(0, 5);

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

  return (
    <section
      aria-labelledby="todo-card-title"
      className={cn(
        'flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-2xs',
        className
      )}
      data-testid="todo-card"
    >
      {/* Header with Title */}
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2">
          <ListTodo className="size-4 text-primary shrink-0" aria-hidden="true" />
          <h3
            id="todo-card-title"
            className="text-sm font-bold tracking-tight text-foreground"
          >
            To do
          </h3>
        </div>

        {!isComplete && <span aria-label={`${missingItems.length} missing details`} className="rounded-md bg-muted px-2 py-1 text-xs font-mono tabular-nums text-muted-foreground">{missingItems.length}</span>}
      </div>

      {/* Complete State */}
      {isComplete ? (
        <div
          className="my-6 flex flex-col items-center justify-center gap-2 text-center"
          data-testid="todo-complete-state"
        >
          <div className="flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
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
          <div className="mt-4">
            <p className="text-sm font-semibold text-foreground">
              <span className="tabular-nums">{remainingCount}</span> sections to complete
            </p>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Review the missing details below to keep this record up to date.
            </p>
          </div>

          {/* Next 5 Gaps List */}
          <div className="mt-4 border-t border-border/40 pt-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">
              Next to complete
            </p>

            <ul
              aria-label="Pending details to complete"
              className="divide-y divide-border/30 text-xs"
            >
              {next5Gaps.map((gap) => (
                <li
                  key={`${gap.sectionKey}-${gap.fieldKey}`}
                  className="flex min-h-11 items-center justify-between py-2 gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-foreground block break-words">
                      {gap.label}
                    </span>
                    {gap.sectionTitle !== gap.label && (
                      <span className="text-[11px] text-muted-foreground block break-words">
                        {gap.sectionTitle}
                      </span>
                    )}
                  </div>

                  {canEdit && !isAsOf && employeeId ? (
                    onOpenDocumentAdd && (gap.sectionKey === 'documents' || gap.fieldKey === 'identityCard' || gap.fieldKey === 'passport') ? (
                      <button
                        type="button"
                        onClick={() => {
                          const targetType = gap.fieldKey === 'passport' || gap.label.toLowerCase().includes('passport') ? 'PASSPORT' : 'EMIRATES_ID';
                          onOpenDocumentAdd(targetType);
                        }}
                        className="inline-flex min-h-11 min-w-11 items-center justify-end shrink-0 font-semibold text-primary hover:underline underline-offset-2 text-xs p-1 -m-1"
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
                        className="inline-flex min-h-11 min-w-11 items-center justify-end shrink-0 font-semibold text-primary hover:underline underline-offset-2 text-xs p-1 -m-1"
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

            {/* See All Missing Details Action */}
            {missingItems.length > 5 && (
              <div className="mt-3 pt-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                  className="min-h-11 w-full text-xs font-semibold text-primary hover:text-primary/90 hover:bg-primary/5 justify-between px-2"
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
                  <Badge variant="outline" className="text-[10px] font-mono tabular-nums">
                    {group.items.length} item{group.items.length === 1 ? '' : 's'}
                  </Badge>
                </div>

                <ul className="divide-y divide-border/30 text-xs">
                  {group.items.map((gap) => (
                    <li
                      key={gap.fieldKey}
                      data-testid="missing-gap-row"
                      className="flex min-h-11 items-center justify-between py-2 gap-2"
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
                            className="font-semibold text-primary hover:underline underline-offset-2 text-xs"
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
                            className="font-semibold text-primary hover:underline underline-offset-2 text-xs"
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

