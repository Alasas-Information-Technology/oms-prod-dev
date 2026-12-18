'use client';

import { AlertTriangle } from 'lucide-react';
import type { BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  BudgetOptionsResult,
  JobProfileSummary,
  PresetField,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { Skeleton } from '@/components/ui/skeleton';
import { ProfilePreset } from '../ProfilePreset';
import { BudgetGradeCard } from './BudgetGradeCard';

export function BudgetDataLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-xl border border-border p-4"
      data-testid={`loading-${label === 'grades' ? 'grades' : 'budget-lines'}`}
    >
      <p className="text-sm text-muted-foreground">Loading {label}…</p>
      <div aria-hidden="true" className="space-y-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="size-6 shrink-0 motion-reduce:after:animate-none" />
            <Skeleton className="h-5 flex-1 motion-reduce:after:animate-none" />
            <Skeleton className="h-8 w-24 motion-reduce:after:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface BudgetGradesQuestionProps {
  resources: number;
  roleName: string;
  levelName: string;
  locationName: string;
  options: BudgetOptionsResult | null;
  optionsLoading: boolean;
  optionsError: string | null;
  noGradesAvailable: boolean;
  selectedGrades: Record<string, number>;
  savedBudget: SavedBudgetDetail | null;
  gradesTouched: boolean;
  planningMonths: number;
  costCalculation: BudgetCostResult;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  onReset?: (field: PresetField) => void;
  onGradeToggle: (gradeId: string) => void;
  onGradeCountChange: (gradeId: string, countStr: string) => void;
}

/** Step 3 Question 1: Grade selection and monthly/term cost cards. */
export function BudgetGradesQuestion({
  resources,
  roleName,
  levelName,
  locationName,
  options,
  optionsLoading,
  optionsError,
  noGradesAvailable,
  selectedGrades,
  savedBudget,
  gradesTouched,
  planningMonths,
  costCalculation,
  profile,
  resetting,
  onReset,
  onGradeToggle,
  onGradeCountChange,
}: BudgetGradesQuestionProps) {
  return (
    <div id="question-group-grades" data-testid="question-group-grades" className="space-y-4">
      <div className="w-full flex flex-col lg:flex-row lg:justify-between">
        <p className="text-xs sm:text-[13px] text-muted-foreground">
          Pick grades and enter positions. The total must equal <strong className="text-foreground">{resources}</strong>.
        </p>
        <ProfilePreset 
        profile={profile} 
        onReset={onReset} 
        resetting={resetting} 
        field="GRADE"
        className='bg-background px-4 py-[2px] rounded-2xl text-muted-foreground border border-border'
         />
      </div>

      {optionsLoading ? (
        <BudgetDataLoading label="grades" />
      ) : optionsError ? null : noGradesAvailable ? (
        <div
          data-testid="no-grades-warning"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">No grades available</p>
            <p className="mt-0.5">
              No grades are set up for {roleName}, {levelName}, {locationName}. Ask HR to add them, or change the level or location.
            </p>
          </div>
        </div>
      ) : (
        <div
          role="region"
          aria-label="Grade allocation"
          data-testid="grades-table"
          className="flex flex-col gap-3 p-3 bg-background border border-border rounded-2xl"
        >
          {options?.grades.map((grade) => {
            const isSelected = selectedGrades[grade.gradeId] !== undefined;
            const count = selectedGrades[grade.gradeId] ?? 0;
            const gradeCost = costCalculation.grades.find((g) => g.gradeId === grade.gradeId);
            const savedGrade = savedBudget?.grades?.find((sg) => sg.gradeId === grade.gradeId);
            const isGradeAuto = isSelected && !gradesTouched && savedGrade?.source === 'AUTO';

            return (
              <BudgetGradeCard
                key={grade.gradeId}
                grade={grade}
                isSelected={isSelected}
                count={count}
                maxResources={resources}
                planningMonths={planningMonths}
                gradeCost={gradeCost}
                isGradeAuto={isGradeAuto}
                onToggle={onGradeToggle}
                onCountChange={onGradeCountChange}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
