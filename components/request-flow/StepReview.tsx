"use client";

import React from 'react';
import styles from './ReviewAdvice.module.css';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type {
  AnswerKey,
  ChosenAnswer,
  DesignationSummary,
  RequestCatalog,
  RouteAdvice,
  SavedBudgetDetail,
  ValidationItem,
} from '@/lib/request-flow/types';
import { ANSWER_LABELS, BRAIN_QUESTIONS, optionsFor } from '@/lib/request-flow/answers';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import { AiBlobWarpAvatar } from '../ui/ai-blob-warp';

interface StepReviewProps {
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  role?: DesignationSummary | null;
  roleName?: string | null;
  resources: number;
  preferredRouteCode?: string | null;
  needText?: string | null;
  advicePanel?: React.ReactNode;
  budget?: SavedBudgetDetail | null;
  requisitionNo: string;
  advice: RouteAdvice | null;
  items: ValidationItem[];
  loading: boolean;
  hasUnavailable: boolean;
  onEditStep: (step: number) => void;
  onGetAdvice: () => void;
  onBack?: () => void;
  onDiscard?: () => void;
  advicePendingSave: boolean;
}

function answerValue(catalog: RequestCatalog, key: AnswerKey, chosen: ChosenAnswer | null) {
  if (!chosen) return 'Not answered';
  const option = optionsFor(catalog, key).find((item) => item.value === chosen.value);
  return option?.label ?? `${chosen.label} (no longer available)`;
}

export function StepReview({
  catalog,
  answers,
  role,
  roleName,
  resources = 1,
  preferredRouteCode,
  needText,
  advicePanel,
  budget,
  requisitionNo,
  advice,
  items,
  loading,
  hasUnavailable,
  onEditStep,
  onGetAdvice,
  onBack,
  onDiscard,
  advicePendingSave,
}: StepReviewProps) {
  const valid = items.length === 0 && !hasUnavailable && !loading;
  const displayRoleName = roleName || role?.name || 'Not selected';
  const preferredRoute = catalog.routes.find((r) => r.routeCode === preferredRouteCode);

  // Format grades as e.g. "G1 x 2, G2 x 1"
  const gradesFormatted =
    budget?.cost?.grades && budget.cost.grades.length > 0
      ? budget.cost.grades
        .filter((g) => g.resources > 0)
        .map((g) => {
          const foundGrade = budget.grades?.find((bg) => (g.gradeId && bg.gradeId === g.gradeId) || (g.salaryGradeId && bg.salaryGradeId === g.salaryGradeId));
          const code = foundGrade?.code || foundGrade?.name || 'Grade';
          return `${code} × ${g.resources}`;
        })
        .join(', ')
      : 'None selected';

  // Format lines
  const linesList = budget?.lines || [];

  const requestedAmountMinor = budget?.cost?.requestedAmountMinor ?? 0;


  const asked = advice?.askedRoute === advice?.recommendedRoute ? advice?.recommended : advice?.asked;
  const selectedRouteName = preferredRoute?.routeName ?? asked?.name ?? preferredRouteCode ?? 'No route selected';
  const routeRows = [
    ['Route', selectedRouteName, advice?.recommended.name],
    ...(advice ? [
      ['Route fit', asked?.fitPct != null ? `${asked.fitPct}%` : 'Not scored', advice.recommended.fitPct != null ? `${advice.recommended.fitPct}%` : 'Not scored'],
      ['Time to start', asked?.startText ?? preferredRoute?.startText, advice.recommended.startText],
      ['Commitment', asked?.commitmentText ?? preferredRoute?.commitmentText, advice.recommended.commitmentText],
      ['Cost model', asked?.costModel ?? preferredRoute?.costModel, advice.recommended.costModel],
    ] : []),
  ];
  const brainRows = BRAIN_QUESTIONS.map((key) => [
    ANSWER_LABELS[key],
    answerValue(catalog, key, answers[key]),
    'Not assessed separately',
  ]);

  function comparison(rows: (string | null | undefined)[][]) {
    return (
      <table className={styles.comparison} data-advice={Boolean(advice)}>
        <thead>
          <tr>
            <th scope="col">Parameter</th>
            <th scope="col">Your request</th>
            {advice && <th scope="col">FLEXIS advice</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, request, recommendation]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{request || 'Not specified'}</td>
              {advice && <td>{recommendation || 'Not specified'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <div className={styles.review} data-testid="step-review-container">
      <div className={advice ? styles.ledger : "grid min-w-0 gap-4"}>
        <section data-testid="brief-card" className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{requisitionNo}</p>
              <h2 id="requisition-review-summary" tabIndex={-1} className="text-2xl font-semibold">Summary</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" data-testid="edit-brief-link" className="min-h-11" onClick={() => onEditStep(1)}>
                <Edit2 aria-hidden="true" />Edit need
              </Button>
              {!advicePanel && (
                <Button
                  type="button"
                  data-testid="get-advice-button"
                  className="min-h-11 text-foreground dark:text-primary-foreground"
                  onClick={onGetAdvice}
                  disabled={!valid || advicePendingSave}
                >
                  <AiBlobWarpAvatar /> Get FLEXIS advice<ArrowRight aria-hidden="true" />
                </Button>
              )}
            </div>
          </header>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-[repeat(auto-fit,minmax(7rem,1fr))]">
            {[
              ['Role', displayRoleName],
              ['Positions', resources],
              ['Selected route', selectedRouteName],
              ['Budget type', budget?.fundingType?.toLowerCase() ?? 'Not specified'],
              ['Requested amount', budget?.cost ? formatFilsToAed(requestedAmountMinor) : 'Not calculated'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold first-letter:uppercase">{value}</dd>
              </div>
            ))}
          </dl>
          <div data-testid="brief-text-display">
            <h3 className="text-sm text-muted-foreground">Description</h3>
            <p className="whitespace-pre-wrap break-words">{needText?.trim() || 'No description provided'}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <h3 className="font-semibold">Budget availability</h3>
            {linesList.length > 0 ? <ul className="mt-1 space-y-1">
              {linesList.map((line) => <li key={line.budgetLineId} className="flex flex-wrap justify-between gap-x-4">
                <span>{line.code} · {line.name}</span>
                <div className="tabular-nums">
                  <p>{formatFilsToAed(line.availableMinor)} available</p>
                  {(line.reservedMinor ?? 0) > 0 && <p>Already reserved {formatFilsToAed(line.reservedMinor ?? 0)}</p>}
                  {linesList.length === 1 && requestedAmountMinor > line.availableMinor + (line.reservedMinor ?? 0) &&
                    <p className="text-destructive">Shortfall {formatFilsToAed(requestedAmountMinor - line.availableMinor - (line.reservedMinor ?? 0))}</p>}
                </div>
              </li>)}
            </ul> : <p className="text-muted-foreground">No budget line selected</p>}
          </div>
          {comparison(advice ? routeRows : brainRows)}
          {advice && <details><summary className="cursor-pointer py-2 text-sm font-semibold">Brain parameters</summary>{comparison(brainRows)}</details>}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" className="min-h-11" onClick={() => onEditStep(2)}><Edit2 aria-hidden="true" />Edit Brain answers</Button>
          </div>
        </section>
        {advice && <aside className={`rounded-xl border border-border p-5 space-y-4 ${styles.rail}`} aria-label="FLEXIS summary">
          <h2 className="text-sm font-semibold">FLEXIS summary</h2>
          <div><p className="text-sm text-muted-foreground">Recommended route</p><h3 className="text-xl font-semibold">{advice.recommended.name}</h3></div>
          {advice.recommended.fitPct != null && <p className="font-semibold">{advice.recommended.fitPct}% fit</p>}
          <p className="text-sm">{advice.headline}</p>
          <ul className="list-disc space-y-2 pl-5 text-sm">{advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
        </aside>}
        {advicePanel}
        <details className="rounded-xl border border-border bg-card">
          <summary className="cursor-pointer p-4 font-semibold">Budget details</summary>
          {/* Section 3: Budget */}
          <section
            data-testid="section-budget"
            data-testid-legacy="summary-card-budget"
            className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Budget
              </h2>
              <Button
                variant="ghost"
                type="button"
                data-testid="edit-budget"
                data-testid-step="3"
                onClick={() => onEditStep(3)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-primary/10 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-muted-foreground">Funding Type</dt>
                <dd
                  data-testid="review-funding-type"
                  className="font-bold text-sm text-foreground mt-0.5"
                >
                  {budget?.fundingType === 'BUDGETED'
                    ? 'Budgeted'
                    : budget?.fundingType === 'UNALLOCATED'
                      ? 'Unallocated'
                      : budget?.fundingType === 'UNBUDGETED'
                        ? 'Unbudgeted'
                        : 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Grades</dt>
                <dd
                  data-testid="review-grades"
                  className="font-semibold text-sm text-foreground mt-0.5"
                >
                  {gradesFormatted}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Covered Status</dt>
                <dd
                  data-testid="review-covered-status"
                  className={`font-semibold text-sm mt-0.5 ${budget?.fundingType === 'UNBUDGETED'
                    ? 'text-amber-600 dark:text-amber-400'
                    : budget?.covered
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600'
                    }`}
                >
                  {budget?.fundingType === 'UNBUDGETED'
                    ? 'Unbudgeted request'
                    : budget?.covered
                      ? 'Fully covered'
                      : 'Not covered'}
                </dd>
              </div>
            </dl>

            {/* Budget Lines list */}
            {linesList.length > 0 && (
              <div className="pt-2 border-t border-border/60 space-y-2">
                <div className="text-xs font-semibold text-foreground">Selected budget line</div>
                <ul
                  data-testid="review-budget-lines"
                  className="divide-y divide-border/60 border border-border rounded-lg overflow-hidden text-xs"
                >
                  {linesList.map((line) => (
                    <li
                      key={line.budgetLineId}
                      className="p-2.5 flex items-center justify-between gap-2 bg-muted/20"
                    >
                      <div>
                        <div className="font-semibold text-foreground">{line.code}</div>
                        <div className="text-muted-foreground text-[11px]">
                          {line.name} · {line.ownerName || 'No owner'}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* If UNBUDGETED, display the reason */}
            {budget?.fundingType === 'UNBUDGETED' && budget.additionalBudgetReason && (
              <div className="pt-2 border-t border-border/60 space-y-1">
                <div className="text-xs font-semibold text-foreground">Unbudgeted Reason</div>
                <p
                  data-testid="review-unbudgeted-reason"
                  className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg"
                >
                  {budget.additionalBudgetReason}
                </p>
              </div>
            )}

            <div className={styles.money}>
              <span className="font-semibold text-foreground">Calculated request amount</span>
              <span data-testid="review-requested-amount" className="tabular-nums font-semibold">
                {formatFilsToAed(requestedAmountMinor)}
              </span>
            </div>
          </section>
        </details>
        {!advicePanel && <Card className="space-y-4 p-4">
          {/* Checklist built from /validate */}
          <div data-testid="ready-for-advice-checklist" className="space-y-3">
            {items.length === 0 && !hasUnavailable && !loading ? (
              <div
                data-testid="ready-for-advice-valid"
                className="p-3.5 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="font-medium">All required answers and budget are complete</span>
              </div>
            ) : null}

            {items.length > 0 ? (
              <div
                data-testid="missing-items-box"
                className="space-y-2 rounded-xl border border-danger/30 bg-danger/5 p-3.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-danger">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Missing Requirements ({items.length})</span>
                </div>
                <ul className="space-y-2 text-xs">
                  {items.map((item, index) => (
                    <li
                      key={`${item.question}-${index}`}
                      data-testid={`missing-item-${item.step}`}
                      className="flex items-start justify-between gap-2 text-danger"
                    >
                      <span className="leading-snug">{item.message}</span>
                      <Button
                        variant="ghost"
                        type="button"
                        data-testid={`jump-to-step-${item.step}`}
                        onClick={() => onEditStep(item.step)}
                        className="font-bold underline shrink-0 hover:text-danger/80 min-h-[32px] inline-flex items-center"
                      >
                        Step {item.step}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {hasUnavailable ? (
              <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-2">
                <span>An answer is no longer active.</span>
                <Button
                  variant="ghost"
                  type="button"
                  data-testid="jump-to-unavailable"
                  onClick={() => onEditStep(2)}
                  className="font-bold underline shrink-0 hover:text-amber-800 min-h-[32px] inline-flex items-center"
                >
                  Fix in Step 2
                </Button>
              </div>
            ) : null}
          </div>

          {/* Secondary actions: Back and Discard */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
            <Button
              variant="ghost"
              type="button"
              size="sm"
              data-testid="review-back-button"
              onClick={() => (onBack ? onBack() : onEditStep(3))}
              className="min-h-[36px] text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </Button>

            {onDiscard && (
              <Button
                variant="ghost"
                type="button"
                size="sm"
                data-testid="review-discard-button"
                onClick={onDiscard}
                className="min-h-[36px] text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Discard draft</span>
              </Button>
            )}
          </div>
        </Card>}

      </div>
    </div>
  );
}
