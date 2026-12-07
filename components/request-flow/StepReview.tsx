"use client";

import { ProfilePreset } from './ProfilePreset';
import type { JobProfileSummary } from '@/lib/request-flow/types';
import React from 'react';
import styles from './ReviewAdvice.module.css';
import { AlertCircle, ArrowLeft, CheckCircle2, ChevronDown, Edit2, Trash2 } from 'lucide-react';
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
import AiOrb from '../ui/ai-orb';
import { cn } from '@/lib/utils';

interface StepReviewProps {
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  role?: DesignationSummary | null;
  roleText?: string | null;
  roleName?: string | null;
  jobFamilyId?: string | null;
  profile?: JobProfileSummary | null;
  jd?: import('@/lib/request-flow/types').WizardJobDescription | null;
  jdAdditionalText?: string | null;
  durationValue?: number | null;
  durationUnit?: 'WEEK' | 'MONTH' | null;
  resources: number;
  preferredRouteCode?: string | null;
  needText?: string | null;
  advicePanel?: React.ReactNode;
  scoringPanel?: React.ReactNode;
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

function getAdvisedBrainValue(
  key: AnswerKey,
  catalog: RequestCatalog,
  answers: Record<AnswerKey, ChosenAnswer | null>,
  advice: RouteAdvice | null,
): React.ReactNode {
  if (!advice) return null;

  const rec = advice.recommended;
  const code = (rec.code || '').toUpperCase();
  const userChosen = answers[key];
  const userText = answerValue(catalog, key, userChosen);
  const hasUserAnswer = userChosen != null && userText !== 'Not answered';

  switch (key) {
    case 'speed':
      return rec.startText ? (
        <span className="font-semibold text-foreground">{rec.startText}</span>
      ) : (
        'Standard route timeline'
      );

    case 'duration':
      return rec.commitmentText ? (
        <span className="font-semibold text-foreground">{rec.commitmentText}</span>
      ) : (
        'Standard engagement'
      );

    case 'workType':
      return rec.costModel ? (
        <span>
          <span className="font-semibold text-foreground">{rec.name}</span>{' '}
          <span className="text-xs text-muted-foreground">({rec.costModel})</span>
        </span>
      ) : (
        <span className="font-semibold text-foreground">{rec.name}</span>
      );

    case 'situation':
      if (code === 'L') return 'Project / Defined term';
      if (code === 'F') return 'Permanent core capacity';
      if (code === 'E' || code === 'X') return 'Specialized / Seasonal surge';
      if (code === 'I') return 'Interim vacancy cover';
      if (code === 'S' || code === 'D') return 'Managed service / Milestone';
      if (code === 'AI') return 'Process automation';
      return hasUserAnswer ? `${userText} (aligned with ${rec.name})` : 'Aligned with route';

    case 'hours':
      if (code === 'AI') return '24/7 continuous operation';
      if (code === 'S' || code === 'D' || code === 'X') return 'Flexible / deliverable schedule';
      return hasUserAnswer ? `${userText} (standard)` : 'Full time standard';

    case 'location':
      return hasUserAnswer ? (
        <span className="inline-flex items-center gap-1.5 flex-wrap">
          <span>{userText}</span>
          <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Supported</span>
          </span>
        </span>
      ) : (
        'As required'
      );

    case 'level':
      return hasUserAnswer ? (
        <span className="inline-flex items-center gap-1.5 flex-wrap">
          <span>{userText}</span>
          <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Confirmed</span>
          </span>
        </span>
      ) : (
        'As specified'
      );

    case 'area':
      return hasUserAnswer ? (
        <span className="inline-flex items-center gap-1.5 flex-wrap">
          <span>{userText}</span>
          <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Confirmed</span>
          </span>
        </span>
      ) : (
        'As specified'
      );

    default:
      return 'Aligned';
  }
}

type ComparisonRow = [string, React.ReactNode, React.ReactNode];

function routeFit(score: number | null | undefined) {
  if (score == null || !Number.isFinite(score)) return 'Not scored';

  return (
    <div className={styles.fit}>
      <span>{score}%</span>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
    </div>
  );
}

export function StepReview({
  catalog,
  answers,
  role,
  roleName,
  jobFamilyId,
  profile,
  jd,
  jdAdditionalText,
  durationValue,
  durationUnit,
  resources = 1,
  preferredRouteCode,
  needText,
  advicePanel,
  scoringPanel,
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
  const singleLine = linesList.length === 1 ? linesList[0] : undefined;
  const fundingCapacity = singleLine && Number.isFinite(singleLine.availableMinor)
    ? singleLine.availableMinor + (singleLine.reservedMinor ?? 0)
    : null;
  const coverage = fundingCapacity !== null && Number.isFinite(fundingCapacity)
    && Number.isFinite(requestedAmountMinor) && requestedAmountMinor > 0
    ? Math.max(0, Math.min(100, fundingCapacity / requestedAmountMinor * 100))
    : null;

  const asked = advice?.askedRoute === advice?.recommendedRoute ? advice?.recommended : advice?.asked;
  const selectedRouteName = preferredRoute?.routeName ?? asked?.name ?? preferredRouteCode ?? 'No route selected';
  const timeToStart = preferredRoute?.startText ?? asked?.startText ?? 'Not specified';
  const routeRows: ComparisonRow[] = [
    ['Route', selectedRouteName, advice?.recommended.name],
    ...(advice ? [
      ['Route fit', routeFit(asked?.fitPct), routeFit(advice.recommended.fitPct)],
      ['Time to start', asked?.startText ?? preferredRoute?.startText, advice.recommended.startText],
      ['Commitment', asked?.commitmentText ?? preferredRoute?.commitmentText, advice.recommended.commitmentText],
      ['Cost model', asked?.costModel ?? preferredRoute?.costModel, advice.recommended.costModel],
    ] satisfies ComparisonRow[] : []),
  ];
  const brainRows = BRAIN_QUESTIONS.map<ComparisonRow>((key) => {
    if (key === 'duration') {
      const durText = durationValue && durationUnit
        ? `${durationValue} ${durationUnit === 'WEEK' ? (durationValue === 1 ? 'week' : 'weeks') : (durationValue === 1 ? 'month' : 'months')}`
        : answerValue(catalog, key, answers[key]);
      return [ANSWER_LABELS[key], durText, getAdvisedBrainValue(key, catalog, answers, advice)];
    }
    const val = answerValue(catalog, key, answers[key]);
    return [
      ANSWER_LABELS[key],
      profile && (key === 'level' || key === 'location') ? (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span>{val}</span>
          <ProfilePreset profile={profile} field={key === 'level' ? 'LEVEL' : 'LOCATION'} />
        </span>
      ) : (
        val
      ),
      getAdvisedBrainValue(key, catalog, answers, advice),
    ];
  });
  const functionalAreaName =
    (catalog.functionalAreas ?? catalog.areas ?? []).find((a) => a.id === jobFamilyId)?.name ??
    answers.area?.label ??
    'Not specified';

  function comparison(rows: ComparisonRow[], adviceId?: string) {
    return (
      <table key={adviceId} className={styles.comparison} data-advice={Boolean(advice)} data-result={Boolean(adviceId)}>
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
              <h2 id="requisition-review-summary" tabIndex={-1} className="text-2xl font-semibold">{displayRoleName}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" data-testid="edit-brief-link" className="min-h-11" onClick={() => onEditStep(1)}>
                <Edit2 aria-hidden="true" />Edit need
              </Button>
              {!advicePanel && (
                <Button
                  type="button"
                  data-testid="get-advice-button"
                  className="min-h-11"
                  onClick={onGetAdvice}
                  disabled={!valid || advicePendingSave}
                >
                  <AiOrb
                    state={advicePendingSave ? 'thinking' : 'idle'}
                    colorToken='#ffffff'
                    size="sm"
                    decorative
                  /> Get FLEXIS advice
                </Button>
              )}
            </div>
          </header>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-[repeat(auto-fit,minmax(7rem,1fr))]">
            {[
              ['Job family', functionalAreaName],
              ['Positions', resources],
              ['Selected route', selectedRouteName],
              ['Time to start (from route)', timeToStart],
              ['Budget type', budget?.fundingType?.toLowerCase() ?? 'Not specified'],
              ['Requested amount', budget?.cost ? formatFilsToAed(requestedAmountMinor) : 'Not calculated'],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className={cn("font-semibold first-letter:uppercase", {
                  'text-green-600': label === 'Requested amount',
                })}>{value}</dd>
              </div>
            ))}
          </dl>
          <div data-testid="brief-text-display" className="space-y-3">
            <h3 className="text-sm text-muted-foreground">Description</h3>
            <p className="whitespace-pre-wrap break-words">{needText?.trim() || 'No description provided'}</p>
            {(jd?.standard || jd?.standardText) && (
              <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-1.5 text-xs" data-testid="review-jd-standard">
                <p className="font-semibold text-muted-foreground">Standard</p>
                {jd.standard ? (
                  jd.standard.text ? (
                    <p className="whitespace-pre-line text-foreground">{jd.standard.text}</p>
                  ) : (
                    <>
                      <p className="font-semibold text-foreground">{jd.standard.title}</p>
                      <p className="text-foreground">{jd.standard.summary}</p>
                      <p className="whitespace-pre-line text-foreground">{jd.standard.responsibilities}</p>
                      <p className="whitespace-pre-line text-foreground">{jd.standard.requirements}</p>
                    </>
                  )
                ) : (
                  <p className="whitespace-pre-line text-foreground">{jd.standardText}</p>
                )}
              </div>
            )}
            {(jdAdditionalText?.trim() || jd?.additionalText?.trim()) && (
              <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-1 text-xs" data-testid="review-jd-additional">
                <p className="font-semibold text-muted-foreground">Added for this request</p>
                <p className="whitespace-pre-wrap text-foreground">{jdAdditionalText?.trim() || jd?.additionalText?.trim()}</p>
              </div>
            )}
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
            {coverage !== null && (
              <div className={styles.coverage} data-covered={coverage === 100}>
                <div className={styles.coverageLabel}>
                  <span>Funding coverage</span>
                  <span>{Math.floor(coverage)}% of request covered</span>
                </div>
                <div className={styles.track} aria-hidden="true">
                  <div className={styles.fill} style={{ width: `${coverage}%` }} />
                </div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Brain parameters</h3>
            {comparison(brainRows, advice?.adviceId)}
          </div>
          {advice && (
            <details>
              <summary className={`${styles.disclosure} py-2 text-sm font-semibold`}>
                Route comparison<ChevronDown aria-hidden="true" />
              </summary>
              {comparison(routeRows)}
            </details>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" className="min-h-11" onClick={() => onEditStep(2)}><Edit2 aria-hidden="true" />Edit Brain answers</Button>
          </div>
        </section>
        {advice && <aside className={`rounded-xl border border-border p-5 space-y-4 ${styles.rail}`} aria-label="FLEXIS summary">
          <h2 className="text-sm font-semibold">FLEXIS summary</h2>
          <div><p className="text-sm text-muted-foreground">Recommended route</p><h3 className="text-xl font-semibold">{advice.recommended.name}</h3></div>
          {advice.recommended.fitPct != null && <p className="font-semibold">{advice.recommended.fitPct}% fit</p>}
          <p className="text-sm">{advice.headline}</p>
          <ul className={`${styles.reasons} list-disc space-y-2 pl-5 text-sm`}>{advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
        </aside>}
        {advicePanel}
        {scoringPanel && <div className="min-w-0 space-y-3">{scoringPanel}</div>}
        <details className="rounded-xl border border-border bg-card">
          <summary className={`${styles.disclosure} p-4 font-semibold`}>
            Budget details<ChevronDown aria-hidden="true" />
          </summary>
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
