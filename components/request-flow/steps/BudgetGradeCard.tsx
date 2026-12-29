'use client';

import { TrendingDown, TrendingUp, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { formatFilsToAed, type BudgetCostGradeResult } from '@/lib/request-flow/budget-cost';
import type { BudgetOptionGrade } from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';

interface BudgetGradeCardProps {
  grade: BudgetOptionGrade;
  isSelected: boolean;
  count: number;
  maxResources: number;
  planningMonths: number;
  gradeCost?: BudgetCostGradeResult;
  isGradeAuto: boolean;
  onToggle: (gradeId: string) => void;
  onCountChange: (gradeId: string, value: string) => void;
}

/** Card representation of a selectable salary grade with monthly range and min/max budget tiles. */
export function BudgetGradeCard({
  grade,
  isSelected,
  count,
  maxResources,
  planningMonths,
  gradeCost,
  isGradeAuto,
  onToggle,
  onCountChange,
}: BudgetGradeCardProps) {
  const monthLabel = `${planningMonths} ${planningMonths === 1 ? 'mo' : 'mos'}`;

  return (
    <article
      data-testid={`grade-row-${grade.code}`}
      className={cn(
        'flex flex-col gap-2 rounded-2xl border p-3 transition-colors',
        isSelected
          ? 'border-primary bg-primary/[0.75px] ring-1 ring-primary/20 dark:bg-primary/10'
          : 'border-border bg-surface hover:border-primary/75 hover:right-1 hover:ring-primary/75',
      )}
    >
      <div className="flex flex-col gap-3  sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Checkbox
            data-testid={`grade-checkbox-${grade.code}`}
            aria-label={`Select grade ${grade.code}`}
            checked={isSelected}
            onCheckedChange={() => onToggle(grade.gradeId)}
            className="mt-0.5 size-5 shrink-0 rounded-md border-border cursor-pointer"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm sm:text-base font-bold tracking-tight text-foreground">
                {grade.code}
              </span>
              {grade.isProfileGrade && (
                <span className="inline-flex items-center rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-foreground dark:bg-primary/25">
                  Job profile grade
                </span>
              )}
              {isGradeAuto && (
                <Badge variant="default" data-testid={`auto-tag-grade-${grade.code}`}>
                  Selected automatically
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{grade.name}</p>
          </div>
        </div>

        <div
          className={cn(
            "inline-flex shrink-0 self-start sm:self-center items-center gap-2 rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-foreground",
            isSelected ? "bg-primary/10" : "bg-surface"
          )}
        >
          <Users className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="text-muted-foreground">Positions:</span>
          {isSelected ? (
            <span className='text-muted-foreground'>
              {count}
            </span>
          ) : (
            <span className="font-semibold text-muted-foreground tabular-nums">—</span>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 border-t border-border pt-3">
        <div className="flex min-w-0 flex-col gap-[2px] justify-between rounded-xl border border-border/80 bg-muted/20 p-3">
          <span className="text-xs text-muted-foreground">Monthly Salary Range</span>
          <span className="text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
            {formatFilsToAed(grade.minSalaryMinor)} – {formatFilsToAed(grade.maxSalaryMinor)} / mo
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-[2px] justify-between rounded-xl border border-primary/40 bg-primary/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Min Budget ({monthLabel})</span>
            <TrendingDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>
          <span className="text-base sm:text-lg font-bold tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere]">
            {isSelected && gradeCost ? formatFilsToAed(gradeCost.minCostMinor) : '—'}
          </span>
        </div>

        <div className="flex min-w-0 flex-col gap-[2px] justify-between rounded-xl bg-secondary p-3 text-white dark:border dark:border-border">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-white/80">Max Budget ({monthLabel})</span>
            <TrendingUp className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          </div>
          <span className="text-base sm:text-lg font-bold tracking-tight text-primary tabular-nums [overflow-wrap:anywhere]">
            {isSelected && gradeCost ? formatFilsToAed(gradeCost.maxCostMinor) : '—'}
          </span>
        </div>
      </div>
    </article>
  );
}
