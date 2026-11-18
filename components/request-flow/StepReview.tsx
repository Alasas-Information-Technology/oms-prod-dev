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
  briefText: string;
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
  briefText,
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
  const allocatedMinor = linesList.reduce((total, line) => total + line.allocatedMinor, 0);

  return (
    <div className={`space-y-6 ${styles.review}`} data-testid="step-review-container">
      {/* ============================================================ */}
      {/* 1. TOP BRIEF CARD (Spec 15.7) */}
      {/* ============================================================ */}
      <section
        data-testid="brief-card"
        className={`rounded-2xl p-5 sm:p-7 space-y-4 ${styles.brief}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Your Request Brief</span>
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

        {/* Brief metadata chips */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-foreground bg-muted px-2.5 py-1 rounded-md">
            Role: <strong className="text-primary font-bold">{displayRoleName}</strong>
          </span>
          <span className="text-muted-foreground bg-muted px-2.5 py-1 rounded-md">
            Positions: <strong className="text-foreground">{resources}</strong>
          </span>
          <span className="text-muted-foreground bg-muted px-2.5 py-1 rounded-md">
            Route in mind:{' '}
            <strong className="text-foreground">
              {preferredRoute ? preferredRoute.routeName : preferredRouteCode || 'Not sure yet'}
            </strong>
          </span>
        </div>

        {/* Server's generated brief text */}
        <div className="space-y-1">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Synthesised Summary
          </div>
          {loading && !briefText ? (
            <p
              data-testid="brief-text-display"
              className="text-sm text-muted-foreground animate-pulse"
              role="status"
            >
              Checking and generating summary…
            </p>
          ) : (
            <p
              data-testid="brief-text-display"
              className="text-sm leading-relaxed text-foreground font-medium sm:text-base"
            >
              {briefText || 'Brief summary not available.'}
            </p>
          )}
        </div>

        {/* Manager's own words */}
        {needText && needText.trim().length > 0 && (
          <div className="space-y-1 pt-2 border-t border-border/60">
            <div className="text-xs text-muted-foreground">In your words:</div>
            <p className="text-xs text-muted-foreground/90 italic bg-muted/30 p-3 rounded-lg">
              &ldquo;{needText}&rdquo;
            </p>
          </div>
        )}
      </section>

      {/* ============================================================ */}
      {/* 2. TWO-COLUMN LAYOUT: 3 SECTIONS ON LEFT, SIDE COLUMN ON RIGHT */}
      {/* ============================================================ */}
      <div className={styles.ledger}>
        {/* Left Column: 3 Detailed Sections */}
        <div className="w-full min-w-0 flex-1 space-y-6">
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
                <dt className="text-muted-foreground">Cost Basis</dt>
                <dd
                  data-testid="review-cost-basis"
                  className="font-semibold text-sm text-foreground mt-0.5"
                >
                  {valueLine(catalog, answers, 'costBasis').value}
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
                <div className="text-xs font-semibold text-foreground">Allocated Budget Lines</div>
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
                      <div className="text-right tabular-nums font-bold text-foreground">
                        {formatFilsToAed(line.allocatedMinor)}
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

            {/* Requested allocation summary bar */}
            <div className={styles.money}>
              <span className="font-semibold text-foreground">Requested Allocation Amount</span>
              <span
                data-testid="review-requested-amount"
                className="tabular-nums font-bold text-sm text-primary"
              >
                {formatFilsToAed(requestedAmountMinor)}
              </span>
              {requestedAmountMinor > 0 && budget?.fundingType !== 'UNBUDGETED' && (
                <>
                  <meter aria-label="Budget line allocation coverage" max={requestedAmountMinor} value={Math.min(allocatedMinor, requestedAmountMinor)} />
                  <span className="text-sm">{formatFilsToAed(allocatedMinor)} allocated to budget lines</span>
                </>
              )}
            </div>
          </section>
        </div>

        {/* ============================================================ */}
        {/* Right Column: "Ready for advice" Side Panel (Spec 15.7) */}
        {/* ============================================================ */}
        <aside
          aria-label="Ready for advice panel"
          className="w-full min-w-0"
        >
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
        </aside>
      </div>
    </div>
  );
}
