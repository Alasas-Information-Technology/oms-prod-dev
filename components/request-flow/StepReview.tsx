"use client";

import { personDisplayName } from '@/lib/request-flow/approval-steps';
import { ProfilePreset } from './ProfilePreset';
import type { JobProfileSummary } from '@/lib/request-flow/types';
import React from 'react';
import styles from './ReviewAdvice.module.css';
import { AlertCircle, CheckCircle2, ChevronDown, Edit2 } from 'lucide-react';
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
import { WIZARD_STEPS } from './WizardRail';

export interface StepReviewData {
  answers: Record<AnswerKey, ChosenAnswer | null>;
  role?: DesignationSummary | null;
  roleName?: string | null;
  jobFamilyId?: string | null;
  profile?: JobProfileSummary | null;
  jd?: import('@/lib/request-flow/types').WizardJobDescription | null;
  jdAdditionalText?: string | null;
  durationValue?: number | null;
  durationUnit?: 'WEEK' | 'MONTH' | null;
  resources?: number;
  preferredRouteCode?: string | null;
  advicePanel?: React.ReactNode;
  scoringPanel?: React.ReactNode;
  budget?: SavedBudgetDetail | null;
  requisitionNo: string;
  advice: RouteAdvice | null;
  items: ValidationItem[];
  loading: boolean;
  reviewFailure?: string | null;
  hasUnavailable: boolean;
}

export interface StepReviewActions {
  onRetryReview: () => void;
  onEditStep: (step: number) => void;
}

export interface StepReviewProps {
  catalog: RequestCatalog;
  data: StepReviewData;
  actions: StepReviewActions;
}

function formatDuration(value?: number | null, unit?: 'WEEK' | 'MONTH' | null): string | null {
  if (!value || !unit) return null;
  const label = unit === 'WEEK' ? (value === 1 ? 'week' : 'weeks') : (value === 1 ? 'month' : 'months');
  return `${value} ${label}`;
}

function answerValue(catalog: RequestCatalog, key: AnswerKey, chosen: ChosenAnswer | null) {
  if (!chosen) return 'Not answered';
  const option = optionsFor(catalog, key).find((item) => item.value === chosen.value);
  return option?.label ?? `${chosen.label} (no longer available)`;
}

type ComparisonRow = [string, React.ReactNode, React.ReactNode?];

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

export function StepReview({ catalog, data, actions }: StepReviewProps) {
  const {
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
    advicePanel,
    scoringPanel,
    budget,
    requisitionNo,
    advice,
    items,
    loading,
    reviewFailure,
    hasUnavailable,
  } = data;
  const { onRetryReview, onEditStep } = actions;
  const description = jdAdditionalText?.trim() || jd?.additionalText?.trim();
  const hasDescription = Boolean(jd?.standard || jd?.standardText || description);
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

  const shortfallMinor = budget?.shortfallMinor
    ?? (fundingCapacity === null ? 0 : Math.max(0, requestedAmountMinor - fundingCapacity));
  const fundingState = budget?.fundingType === 'UNBUDGETED' ? 'unbudgeted'
    : shortfallMinor > 0 ? 'shortfall'
      : budget?.covered ? 'covered' : undefined;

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
  const formattedDuration = formatDuration(durationValue, durationUnit);
  const brainRows = BRAIN_QUESTIONS.map<ComparisonRow>((key) => {
    if (key === 'duration') {
      return [ANSWER_LABELS[key], formattedDuration ?? answerValue(catalog, key, answers[key])];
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
    ];
  });
  const functionalAreaName =
    (catalog.functionalAreas ?? catalog.areas ?? []).find((a) => a.id === jobFamilyId)?.name ??
    answers.area?.label ??
    'Not specified';
  const durationDisplay = formattedDuration ?? answerValue(catalog, 'duration', answers.duration);
  const coveragePctDisplay = coverage !== null ? `${Math.floor(coverage)}% covered` : budget?.fundingType === 'UNBUDGETED' ? 'Unbudgeted' : 'Not linked';

  function comparison(rows: ComparisonRow[], showAdvice = false) {
    return (
      <div className="w-full overflow-x-auto">
        <table className={styles.comparison} data-advice={showAdvice}>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Your request</th>
              {showAdvice && <th scope="col">FLEXIS advice</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, request, recommendation]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{request || 'Not specified'}</td>
                {showAdvice && <td>{recommendation || 'Not specified'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const fundingPanel = (
    <section aria-labelledby="review-funding" data-funding={fundingState} className={`min-w-0 space-y-3 rounded-lg bg-muted/50 px-4 py-3 text-sm ${styles.funding}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="review-funding" className="font-semibold">Budget availability</h2>
        <Button type="button" variant="link" className={`min-h-11 shrink-0 px-0 ${styles.accentLink}`} onClick={() => onEditStep(3)}>
          Edit budget
        </Button>
      </div>
      <dl className="flex flex-wrap items-start gap-x-6 gap-y-2">
        <div>
          <dt className="text-muted-foreground">Requested amount</dt>
          <dd data-testid="review-requested-amount" className="text-lg font-semibold tabular-nums">
            {budget?.cost ? formatFilsToAed(requestedAmountMinor) : 'Not calculated'}
          </dd>
        </div>
        {shortfallMinor > 0 && <div>
          <dt className="text-muted-foreground">Shortfall</dt>
          <dd className="text-lg font-semibold text-destructive tabular-nums">{formatFilsToAed(shortfallMinor)}</dd>
        </div>}
      </dl>
      {linesList.length > 0 ? <ul className="divide-y divide-border border-t border-border">
        {linesList.map((line) => <li key={line.budgetLineId} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2">
          <span className="min-w-0 break-words">{line.code} · {line.name}</span>
          <div className="tabular-nums">
            <p>{formatFilsToAed(line.availableMinor)} available</p>
            {(line.reservedMinor ?? 0) > 0 && <p className="text-muted-foreground">{formatFilsToAed(line.reservedMinor ?? 0)} reserved</p>}
          </div>
        </li>)}
      </ul> : <p className="text-muted-foreground">{budget?.fundingType === 'UNBUDGETED' ? 'This request is unbudgeted.' : 'No budget line selected'}</p>}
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
    </section>
  );

  const referenceDisclosures = (
    <div className="rounded-xl border border-border bg-card divide-y divide-border">
      <details>
        <summary className={`${styles.disclosure} px-4 py-2 text-sm font-semibold`}>
          Original request details<ChevronDown aria-hidden="true" />
        </summary>
        <div className="space-y-4 px-4 pb-4">
          <dl className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {[
              ['Job family', functionalAreaName],
              ['Time to start (from route)', timeToStart],
              ['Budget type', budget?.fundingType?.toLowerCase() ?? 'Not specified'],
            ].map(([label, value]) => (
              <div className="min-w-0" key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold first-letter:uppercase [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
          {advicePanel && fundingPanel}
          {!advicePanel && <div className="space-y-2">
            <h2 className="font-semibold">Brain parameters</h2>
            {comparison(brainRows)}
          </div>}
          {advice && <details>
            <summary className={`${styles.disclosure} py-2 text-sm font-semibold`}>
              Route comparison<ChevronDown aria-hidden="true" />
            </summary>
            {comparison(routeRows, true)}
          </details>}
          <Button variant="ghost" className="min-h-11" onClick={() => onEditStep(2)}><Edit2 aria-hidden="true" />Edit Brain answers</Button>
        </div>
      </details>

      {hasDescription && (
        <details>
          <summary className={`${styles.disclosure} px-4 py-2 text-sm font-semibold`}>
            Job description <ChevronDown aria-hidden="true" />
          </summary>
          <div data-testid="brief-text-display" className="max-w-prose space-y-4 px-4 pb-4 text-sm leading-relaxed">
            {(jd?.standard || jd?.standardText) && (
              <div data-testid="review-jd-standard" className="space-y-1">
                <p className="font-semibold">Standard job description</p>
                {jd.standard && !jd.standard.text ? (
                  <>
                    <p>{jd.standard.title}</p>
                    <p>{jd.standard.summary}</p>
                    <p className="whitespace-pre-line [overflow-wrap:anywhere]">{jd.standard.responsibilities}</p>
                    <p className="whitespace-pre-line [overflow-wrap:anywhere]">{jd.standard.requirements}</p>
                  </>
                ) : <p className="whitespace-pre-line [overflow-wrap:anywhere]">{jd.standard?.text || jd.standardText}</p>}
              </div>
            )}
            {description && <div data-testid="review-jd-additional" className="space-y-1">
              <p className="font-semibold">{jd?.additionalTextLabel ?? 'The need and additions to the job description'}</p>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{description}</p>
            </div>}
          </div>
        </details>
      )}

      <details>
        <summary className={`${styles.disclosure} px-4 py-2 text-sm font-semibold`}>
          Budget details<ChevronDown aria-hidden="true" />
        </summary>
        {/* Section 3: Budget */}
        <section
          data-testid="section-budget"
          data-testid-legacy="summary-card-budget"
          className="px-4 pb-4 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-semibold text-foreground">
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

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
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
                    : 'text-amber-600 dark:text-amber-400'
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
                    className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-muted/20"
                  >
                    <div>
                      <div className="font-semibold text-foreground">{line.code}</div>
                      <div className="text-muted-foreground text-[11px]">
                        {line.name} · {personDisplayName(line.ownerName) ?? 'No owner'}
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
        </section>
      </details>
    </div>
  );

  return (
    <div className={styles.review} data-testid="step-review-container">
      <div className="grid min-w-0 gap-4">
        <header data-testid="brief-card" className={styles.reviewHeader}>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-muted-foreground">{requisitionNo}</p>
              <h1 id="requisition-review-summary" data-wizard-step-heading tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{displayRoleName}</h1>
            </div>
            <Button variant="ghost" data-testid="edit-brief-link" className="min-h-11" onClick={() => onEditStep(1)}>
              <Edit2 aria-hidden="true" />Edit need
            </Button>
          </div>
          <dl className={styles.kpiStrip}>
            <div className={styles.kpiTile}>
              <dt className="text-xs text-muted-foreground">Positions & period</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                {resources} {resources === 1 ? 'person' : 'people'} · {durationDisplay}
              </dd>
            </div>
            <div className={styles.kpiTile}>
              <dt className="text-xs text-muted-foreground">{advicePanel ? 'Requested route' : 'Selected route'}</dt>
              <dd className="mt-0.5 text-sm font-semibold [overflow-wrap:anywhere]">{selectedRouteName}</dd>
            </div>
            <div className={styles.kpiTile}>
              <dt className="text-xs text-muted-foreground">Estimated cost</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                {budget?.cost ? formatFilsToAed(requestedAmountMinor) : 'Not calculated'}
              </dd>
            </div>
            <div className={styles.kpiTile}>
              <dt className="text-xs text-muted-foreground">Budget coverage</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums">{coveragePctDisplay}</dd>
            </div>
          </dl>
        </header>

        {advicePanel && referenceDisclosures}

        {!advicePanel && <div className={styles.reviewOverview}>
          {fundingPanel}
          <section aria-labelledby="review-readiness" data-testid="ready-for-advice-checklist" className="min-w-0 space-y-2 px-1 py-2 text-sm xl:px-3">
            <h2 id="review-readiness" className="font-semibold">Review readiness</h2>
            <p className="text-muted-foreground">Review your FLEXIS results before submitting the request for approval.</p>
            {loading ? <p role="status" className="text-muted-foreground">Checking the request…</p> : reviewFailure ? (
              <div className="space-y-1">
                <p role="alert" className="text-destructive [overflow-wrap:anywhere]">{reviewFailure}</p>
                <Button type="button" variant="outline" className="min-h-11" onClick={onRetryReview}>Retry review</Button>
              </div>
            ) : (
              <>
                {items.length === 0 && !hasUnavailable && <p data-testid="ready-for-advice-valid" className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 font-medium ${styles.ready}`}>
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  Ready for FLEXIS advice
                </p>}
                {items.length > 0 && <div data-testid="missing-items-box">
                  <p className="flex items-center gap-2 font-medium text-destructive">
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    Resolve before getting advice
                  </p>
                  <ul className="divide-y divide-border">
                    {items.map((item, index) => (
                      <li key={`${item.question}-${index}`} data-testid={`missing-item-${item.step}`} className="flex flex-wrap items-center justify-between gap-x-3 py-1.5">
                        <span className="min-w-0 break-words">{item.message}</span>
                        <Button variant="link" type="button" data-testid={`jump-to-step-${item.step}`} onClick={() => onEditStep(item.step)} className={`min-h-11 px-0 ${styles.accentLink}`}>
                          Edit {WIZARD_STEPS[item.step - 1]?.label.toLowerCase() ?? `step ${item.step}`}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>}
                {hasUnavailable && <div className="flex flex-wrap items-center gap-x-3">
                  <p className="text-destructive">An answer is no longer available.</p>
                  <Button variant="link" type="button" data-testid="jump-to-unavailable" className={`min-h-11 px-0 ${styles.accentLink}`} onClick={() => onEditStep(2)}>Edit Brain answers</Button>
                </div>}
              </>
            )}
          </section>
        </div>}

        {advicePanel}

        {!advicePanel && scoringPanel && <div className="min-w-0 space-y-3">{scoringPanel}</div>}
        {!advicePanel && referenceDisclosures}
      </div>
    </div>
  );
}
