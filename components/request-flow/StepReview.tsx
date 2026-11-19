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
  SavedBudgetDetail,
  ValidationItem,
} from '@/lib/request-flow/types';
import { ANSWER_LABELS, optionExists } from '@/lib/request-flow/answers';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';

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
  advisorName: string;
  items: ValidationItem[];
  loading: boolean;
  hasUnavailable: boolean;
  onEditStep: (step: number) => void;
  onGetAdvice: () => void;
  onBack?: () => void;
  onDiscard?: () => void;
  advicePendingSave: boolean;
}

function valueLine(
  catalog: RequestCatalog,
  answers: Record<AnswerKey, ChosenAnswer | null>,
  key: AnswerKey,
): { label: string; value: string; unavailable: boolean } {
  const chosen = answers[key];
  if (!chosen) {
    return { label: ANSWER_LABELS[key] || key, value: 'Not answered', unavailable: false };
  }
  const exists = optionExists(catalog, key, chosen.value);
  return {
    label: ANSWER_LABELS[key] || key,
    value: exists ? chosen.label : `${chosen.label} (no longer available)`,
    unavailable: !exists,
  };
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
  advisorName,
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
            const foundGrade = budget.grades?.find((bg) => bg.gradeId === g.gradeId);
            const code = foundGrade?.code || g.gradeId || 'Grade';
            return `${code} × ${g.resources}`;
          })
          .join(', ')
      : 'None selected';

  // Format lines
  const linesList = budget?.lines || [];

  const requestedAmountMinor = budget?.cost?.requestedAmountMinor ?? 0;


  return (
    <div className={`space-y-6 ${styles.review}`} data-testid="step-review-container">
      <div className={styles.ledger}>
        <div className="min-w-0 space-y-6">
          <section
            data-testid="brief-card"
            className={`rounded-2xl p-5 sm:p-7 space-y-4 ${styles.brief}`}
          >
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)]">
              <div>
                <dt className="text-sm text-muted-foreground">Role</dt>
                <dd className="break-words text-xl font-semibold text-foreground">{displayRoleName}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Positions</dt>
                <dd className="text-xl font-semibold tabular-nums text-foreground">{resources}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Selected route</dt>
                <dd className="break-words text-xl font-semibold text-foreground">
                  {preferredRoute?.routeName ?? preferredRouteCode ?? 'No route selected'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <h2>Request brief</h2>
              </div>
              <Button
                variant="ghost"
                type="button"
                data-testid="edit-brief-link"
                onClick={() => onEditStep(1)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit need</span>
              </Button>
            </div>

            <ul data-testid="brief-text-display" className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {(['situation', 'speed', 'duration', 'hours', 'location', 'level', 'workType', 'area'] as const)
                .filter((key) => answers[key])
                .map((key) => {
                  const item = valueLine(catalog, answers, key);
                  return <li key={key}><strong>{item.label}</strong> · {item.value}</li>;
                })}
            </ul>

            {/* Manager's own words */}
            {needText && needText.trim().length > 0 && (
              <div className="space-y-1 pt-2 border-t border-border/60">
                <div className="text-xs text-muted-foreground">In your words:</div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground bg-muted/30 p-3 rounded-lg">
                  &ldquo;{needText}&rdquo;
                </p>
              </div>
            )}
          </section>

          {/* Section 1: The work */}
          <section
            data-testid="section-the-work"
            data-testid-legacy="summary-card-theWork"
            className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                The work
              </h2>
              <Button
                variant="ghost"
                type="button"
                data-testid="edit-the-work"
                data-testid-step="2"
                onClick={() => onEditStep(2)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Type of work</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'workType').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Level</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'level').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Area</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {answers.area ? valueLine(catalog, answers, 'area').value : 'No specific area'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Section 2: Where and when */}
          <section
            data-testid="section-where-when"
            data-testid-legacy="summary-card-whereWhen"
            className="rounded-xl border border-border bg-card p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Where and when
              </h2>
              <Button
                variant="ghost"
                type="button"
                data-testid="edit-where-when"
                data-testid-step="2"
                onClick={() => onEditStep(2)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Button>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Location</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'location').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Speed</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'speed').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Working hours</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'hours').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Situation</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'situation').value}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="font-semibold text-foreground mt-0.5">
                  {valueLine(catalog, answers, 'duration').value}
                </dd>
              </div>
            </dl>
          </section>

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
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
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
                  className={`font-semibold text-sm mt-0.5 ${
                    budget?.fundingType === 'UNBUDGETED'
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
        </div>

        {/* ============================================================ */}
        {/* Right Column: "Ready for advice" Side Panel (Spec 15.7) */}
        {/* ============================================================ */}
        <aside
          aria-label="Budget and FLEXIS AI advice"
          className={styles.decisionPane}
        >
          <Card className="mb-4 space-y-3 p-4 sm:p-5" data-testid="review-budget-availability">
            <h2 className="text-base font-semibold">Budget available</h2>
            {budget?.fundingType === 'UNBUDGETED' ? (
              <p className="text-sm text-muted-foreground">Additional budget requested. Finance will review this request.</p>
            ) : linesList.length === 1 ? (
              <div className="space-y-2 text-sm">
                <p className="break-words font-medium">{linesList[0].code} · {linesList[0].name}</p>
                <p className="text-xl font-semibold tabular-nums">{formatFilsToAed(linesList[0].availableMinor)}</p>
                <p className="text-muted-foreground">Requested {formatFilsToAed(requestedAmountMinor)}</p>
                {!!linesList[0].reservedMinor && <p className="text-muted-foreground">Already reserved {formatFilsToAed(linesList[0].reservedMinor)}</p>}
                {requestedAmountMinor > linesList[0].availableMinor + (linesList[0].reservedMinor ?? 0) && (
                  <p className="text-destructive">Shortfall {formatFilsToAed(requestedAmountMinor - linesList[0].availableMinor - (linesList[0].reservedMinor ?? 0))}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{loading ? 'Checking budget…' : 'Select one budget line to see its available balance.'}</p>
            )}
          </Card>
          {advicePanel ?? (
          <Card className={`p-5 space-y-5 ${styles.rail}`}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Ready for Advice
            </h3>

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

            {/* Primary Action: Get Advice */}
            <Button
              type="button"
              data-testid="get-advice-button"
              disabled={!valid || advicePendingSave}
              onClick={onGetAdvice}
              className="w-full min-h-[44px] gap-2 font-semibold text-sm shadow-sm"
            >
              {valid ? (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Get {advisorName} advice</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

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
          </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
