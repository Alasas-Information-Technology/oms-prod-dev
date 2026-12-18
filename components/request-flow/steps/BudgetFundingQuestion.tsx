'use client';

import { useId } from 'react';
import { Banknote, Building2, CircleAlert } from 'lucide-react';
import { ChoiceCard } from '@/components/oms/requests/ui/ChoiceCard';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type { BudgetOptionsResult, FundingType, SavedBudgetDetail } from '@/lib/request-flow/types';
import styles from '../BudgetStep.module.css';
import { BudgetDataLoading } from './BudgetGradesQuestion';
import { cn } from '@/components/ui/utils';

const FUNDING_OPTIONS = [
  { type: 'BUDGETED', icon: Banknote, title: 'Budgeted', desc: 'Planned requisition from available department line' },
  { type: 'UNALLOCATED', icon: Building2, title: 'Unallocated', desc: 'Unplanned, but unit has available free budget' },
  { type: 'UNBUDGETED', icon: CircleAlert, title: 'Unbudgeted', desc: 'No budget exists; requires Finance approval' },
] as const;

interface BudgetFundingQuestionProps {
  options: BudgetOptionsResult | null;
  optionsLoading: boolean;
  dataReady: boolean;
  savedBudget: SavedBudgetDetail | null;
  fundingType: FundingType | null;
  fundingTouched: boolean;
  linesTouched: boolean;
  selectedLineId: string;
  requestedAmountMinor: number;
  coveredMinor: number;
  shortfallMinor: number;
  hasLineSelected: boolean;
  showFundingCoverage: boolean;
  showShortfallReason: boolean;
  reason: string;
  autoLines?: boolean;
  autoMessageText?: string | null;
  onFundingTypeChange: (fundingType: FundingType) => void;
  onLineChange: (lineId: string) => void;
  onReasonChange: (reason: string) => void;
}

/** Step 3 Question 2: Funding type choice, budget line allocation, coverage bar, and reason notes. */
export function BudgetFundingQuestion({
  options,
  optionsLoading,
  dataReady,
  savedBudget,
  fundingType,
  fundingTouched,
  linesTouched,
  selectedLineId,
  requestedAmountMinor,
  coveredMinor,
  shortfallMinor,
  hasLineSelected,
  showFundingCoverage,
  showShortfallReason,
  reason,
  autoLines,
  autoMessageText,
  onFundingTypeChange,
  onLineChange,
  onReasonChange,
}: BudgetFundingQuestionProps) {
  const reasonHelpId = useId();

  return (
    <div id="question-group-funding" data-testid="question-group-funding" className="space-y-5">
      <p className="text-xs sm:text-[13px] text-muted-foreground">
        {dataReady ? (
          <>
            Specify where the funding comes from to cover the requested{' '}
            <strong className="text-foreground tabular-nums">{formatFilsToAed(requestedAmountMinor)}</strong>.
          </>
        ) : (
          'Choose how this requisition will be funded.'
        )}
      </p>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            Funding Type <span className="text-destructive">*</span>
          </span>
          {autoLines && !fundingTouched && fundingType && (
            <Badge variant="default" data-testid="auto-tag-funding">
              Selected automatically
            </Badge>
          )}
        </div>
        <div
          className={cn(styles.fundingChoices, "bg-background p-3 border border-border rounded-2xl")}
          data-testid="funding-type-radiogroup"
        >
          {FUNDING_OPTIONS.map((ft) => {
            const isSelected = fundingType === ft.type;
            return (
              <ChoiceCard
                key={ft.type}
                title={ft.title}
                caption={ft.desc}
                hideIntials={true}

                icon={
                  <span className={styles.fundingIcon}>
                    <ft.icon size={19} aria-hidden="true" />
                  </span>
                }
                selected={isSelected}
                layout="stacked"
                onClick={() => onFundingTypeChange(ft.type)}
                buttonProps={{
                  'data-testid': `funding-type-card-${ft.type}`,
                  'aria-pressed': isSelected,
                  className: cn(
                    'min-w-0 p-3.5',
                    isSelected ? 'bg-primary/10' : 'bg-surface'
                  ),
                }}
              />
            );
          })}
        </div>
      </div>

      {optionsLoading ? (
        <BudgetDataLoading label="budget lines" />
      ) : (
        dataReady &&
        showFundingCoverage && (
          <div className="space-y-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={`${reasonHelpId}-line`} className="text-sm font-semibold text-foreground">
                Selected budget line
              </label>
              {!linesTouched &&
                savedBudget?.lines?.length === 1 &&
                (savedBudget.lines[0].selectionSource === 'AUTO' || savedBudget.lines[0].source === 'AUTO') && (
                  <Badge variant="default" data-testid={`auto-tag-line-${savedBudget.lines[0].code}`}>
                    Selected automatically
                  </Badge>
                )}
            </div>

            {savedBudget && savedBudget.lines.length > 1 && (
              <div className="space-y-2.5" data-testid="budget-lines-table">
                {savedBudget.lines.map((line) => (
                  <div
                    key={line.budgetLineId}
                    data-testid={`budget-line-row-${line.code}`}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono font-semibold text-foreground">
                        <span>{line.code}</span>
                        {!linesTouched && (line.selectionSource === 'AUTO' || line.source === 'AUTO') && (
                          <Badge variant="default" data-testid={`auto-tag-line-${line.code}`}>
                            Selected automatically
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground [overflow-wrap:anywhere]">{line.name}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-4 border-t border-border/60 pt-2 tabular-nums sm:border-t-0 sm:pt-0 sm:text-right">
                      <div>
                        <span className="block text-[11px] text-muted-foreground">Available</span>
                        <span className="font-medium text-foreground">{formatFilsToAed(line.availableMinor)}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-muted-foreground">Allocated</span>
                        <span className="font-semibold text-foreground">{formatFilsToAed(line.allocatedMinor)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(!savedBudget || savedBudget.lines.length <= 1) && (
              <>
                <Select value={selectedLineId} onValueChange={onLineChange}>
                  <SelectTrigger
                    id={`${reasonHelpId}-line`}
                    size="lg"
                    disabled={requestedAmountMinor <= 0}
                    className="w-full min-w-0 text-sm bg-card"
                  >
                    <SelectValue placeholder="Choose a budget line" />
                  </SelectTrigger>
                  <SelectContent className="max-w-[calc(100vw-2rem)]">
                    {options?.lines.map((line) => (
                      <SelectItem key={line.budgetLineId} value={line.budgetLineId}>
                        {line.code} · {line.name} · {formatFilsToAed(line.availableMinor)} available
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!options?.lines.length && (
                  <p className="text-sm text-muted-foreground">No eligible budget lines are available.</p>
                )}
              </>
            )}

            {hasLineSelected && (
              <div
                data-testid="budget-lines-footer"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3.5 text-xs font-semibold"
              >
                <span data-testid="covered-amount" className="text-foreground">
                  Covered {formatFilsToAed(coveredMinor)}
                </span>
                {shortfallMinor > 0 && (
                  <span data-testid="not-covered-amount" className="font-bold text-amber-600 dark:text-amber-400">
                    Not covered {formatFilsToAed(shortfallMinor)}
                  </span>
                )}
              </div>
            )}

            {showShortfallReason && (
              <BudgetReasonField
                containerTestId="shortfall-reason-container"
                notice={
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
                    <p data-testid="shortfall-notice" className="font-semibold">
                      {formatFilsToAed(shortfallMinor)} is not covered by your budget lines. Finance will be asked to allocate it.
                    </p>
                  </div>
                }
                label="Reason for Additional Budget Request *"
                placeholder="Explain why additional budget is needed and how it will be funded..."
                reason={reason}
                reasonHelpId={reasonHelpId}
                onChange={onReasonChange}
              />
            )}
          </div>
        )
      )}

      {fundingType === 'UNBUDGETED' && (
        <BudgetReasonField
          containerTestId="unbudgeted-reason-container"
          notice={
            autoMessageText ? (
              <div
                role="status"
                data-testid="auto-unbudgeted-message"
                className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-900 dark:text-amber-200"
              >
                {autoMessageText}
              </div>
            ) : null
          }
          label="Reason for Additional Unbudgeted Request *"
          placeholder="Explain why this role is required outside existing budget and how it will be funded..."
          reason={reason}
          reasonHelpId={reasonHelpId}
          onChange={onReasonChange}
        />
      )}
    </div>
  );
}

/** Shared reason textarea used for both budget shortfalls and unbudgeted requests. */
function BudgetReasonField({
  containerTestId,
  notice,
  label,
  placeholder,
  reason,
  reasonHelpId,
  onChange,
}: {
  containerTestId: string;
  notice?: React.ReactNode;
  label: string;
  placeholder: string;
  reason: string;
  reasonHelpId: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-3 pt-2" data-testid={containerTestId}>
      {notice}
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label htmlFor="additional-budget-reason" className="text-sm font-semibold text-foreground">
          {label}
        </label>
        <span className="text-xs text-muted-foreground">20 to 1,000 characters</span>
      </div>
      <Textarea
        id="additional-budget-reason"
        data-testid="additional-budget-reason"
        aria-describedby={reasonHelpId}
        placeholder={placeholder}
        value={reason}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        className="min-h-[100px] resize-y bg-card text-sm"
      />
      <div id={reasonHelpId} className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
        <span>Must be at least 20 characters for Finance review.</span>
        <span className={reason.length >= 20 ? 'text-emerald-600' : 'text-amber-600'}>
          {reason.length} / 1000
        </span>
      </div>
    </div>
  );
}
