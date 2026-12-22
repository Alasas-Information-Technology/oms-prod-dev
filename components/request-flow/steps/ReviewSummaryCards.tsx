'use client';

import React, { useId } from 'react';
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  IdCard,
  MapPin,
  PieChart,
  RefreshCw,
  SlidersHorizontal,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ANSWER_LABELS, BRAIN_QUESTIONS } from '@/lib/request-flow/answers';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type {
  AnswerKey,
  ChosenAnswer,
  JobProfileSummary,
  LineScoring,
  SavedBudgetDetail,
  SavedBudgetLineDetail,
  WizardJobDescription,
} from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';
import { WeightReason } from '../ScoringWeights';

const PILLAR_PALETTE = [
  { dot: 'bg-[#4AB7B6]', stroke: '#4AB7B6' },
  { dot: 'bg-[#262C50] dark:bg-[#9292D1]', stroke: '#262C50' },
  { dot: 'bg-[#7474C1]', stroke: '#7474C1' },
  { dot: 'bg-[#2E7D32] dark:bg-[#79d99d]', stroke: '#2E7D32' },
  { dot: 'bg-[#ED6C02] dark:bg-[#ffbf69]', stroke: '#ED6C02' },
  { dot: 'bg-[#2B7FFF] dark:bg-[#6bd4d3]', stroke: '#2B7FFF' },
];

const BRAIN_PARAM_ICONS: Partial<Record<AnswerKey, React.ComponentType<{ className?: string }>>> = {
  workType: Wrench,
  level: IdCard,
  location: MapPin,
  speed: Zap,
  hours: Clock,
  situation: RefreshCw,
  duration: Calendar,
};

interface ReviewSummaryCardsProps {
  displayRoleName: string;
  roleBadgeLabel?: string | null;
  functionalAreaName: string;
  resources: number;
  gradeCodesSummary: string;
  gradesFormatted: string;
  workArrangement: string;
  jd?: WizardJobDescription | null;
  description?: string;
  scoring?: LineScoring | null;
  fallbackScoringPanel?: React.ReactNode;
  budget?: SavedBudgetDetail | null;
  linesList: SavedBudgetLineDetail[];
  requestedAmountMinor: number;
  shortfallMinor: number;
  timeToStart: string;
  brainItems: {
    key: AnswerKey;
    label: string;
    value: string;
    profileTag?: string | null;
  }[];
  onEditStep: (step: number) => void;
}

function ReviewScoringDonut({ scoring }: { scoring: LineScoring }) {
  const radius = 50;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(1, scoring.totalPct || 100);

  const segments = scoring.pillars.reduce<
    Array<{
      code: string;
      segmentLength: number;
      offset: number;
      stroke: string;
    }>
  >((acc, pillar, index) => {
    const value = Math.max(0, pillar.weightPct);
    const segmentLength = (value / total) * circumference;
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].segmentLength - acc[acc.length - 1].offset : 0;
    acc.push({
      code: pillar.pillarCode,
      segmentLength,
      offset: -prevEnd,
      stroke: PILLAR_PALETTE[index % PILLAR_PALETTE.length].stroke,
    });
    return acc;
  }, []);

  return (
    <div className="relative mx-auto flex size-36 shrink-0 items-center justify-center sm:mx-0">
      <svg viewBox="0 0 140 140" className="size-36 -rotate-90" aria-hidden="true">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        {segments.map((segment) => (
          <circle
            key={segment.code}
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={segment.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${segment.segmentLength} ${circumference}`}
            strokeDashoffset={segment.offset}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-200"
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold tabular-nums leading-none text-foreground">
          {scoring.totalPct}%
        </span>
        <span className="mt-1 text-[11px] font-medium text-muted-foreground">
          {scoring.pillars.length} {scoring.pillars.length === 1 ? 'Pillar' : 'Pillars'}
        </span>
      </div>
    </div>
  );
}

/** 3-row visual review summary covering Job role & description, Scoring weights, Budget details, and Brain parameters. */
export function ReviewSummaryCards({
  displayRoleName,
  roleBadgeLabel,
  functionalAreaName,
  resources,
  gradeCodesSummary,
  gradesFormatted,
  workArrangement,
  jd,
  description,
  scoring,
  fallbackScoringPanel,
  budget,
  linesList,
  requestedAmountMinor,
  shortfallMinor,
  timeToStart,
  brainItems,
  onEditStep,
}: ReviewSummaryCardsProps) {
  const scoringHeadingId = useId();
  const standardJdSummary =
    jd?.standard?.summary ||
    jd?.standard?.text ||
    jd?.standardText ||
    jd?.missingText ||
    'No standard job description available.';

  const availableFreeMinor =
    budget?.fundingType === 'UNBUDGETED'
      ? 0
      : linesList.reduce((sum, line) => sum + (line.availableMinor ?? 0) + (line.reservedMinor ?? 0), 0);
  const remainingBufferMinor =
    budget?.fundingType === 'UNBUDGETED' ? 0 : Math.max(0, availableFreeMinor - requestedAmountMinor);
  const coveragePct =
    budget?.fundingType === 'UNBUDGETED'
      ? null
      : requestedAmountMinor > 0 && availableFreeMinor > 0
        ? Math.min(100, Math.round((availableFreeMinor / requestedAmountMinor) * 100))
        : budget?.covered
          ? 100
          : linesList.length > 0
            ? 0
            : null;
  const utilizationPct =
    availableFreeMinor > 0
      ? Math.min(100, Math.round((requestedAmountMinor / availableFreeMinor) * 100))
      : requestedAmountMinor > 0
        ? 100
        : 0;
  const budgetTypeLabel =
    budget?.fundingType === 'BUDGETED'
      ? 'Budgeted'
      : budget?.fundingType === 'UNALLOCATED'
        ? 'Unallocated'
        : budget?.fundingType === 'UNBUDGETED'
          ? 'Unbudgeted'
          : 'Not specified';
  const isCovered =
    budget?.fundingType !== 'UNBUDGETED' &&
    (Boolean(budget?.covered) || (requestedAmountMinor > 0 && shortfallMinor === 0 && availableFreeMinor >= requestedAmountMinor));

  return (
    <div className="grid min-w-0 gap-4">
      {/* Row 1: Job role & description */}
      <section className="w-full overflow-hidden rounded-2xl border border-border bg-card print:overflow-visible print:break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Briefcase className="size-4 shrink-0 text-foreground/80" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Job role &amp; description</h2>
            {roleBadgeLabel && (
              <span className="inline-flex items-center rounded-full border border-border bg-background/80 px-2.5 py-0.5 text-xs font-medium text-foreground">
                {roleBadgeLabel}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditStep(1)}
            className="h-8 gap-1.5 rounded-lg bg-card px-3 text-xs print:hidden"
          >
            <Edit2 className="size-3.5" aria-hidden="true" />
            <span>Edit in The Need</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] print:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border/80 bg-muted/20 p-4">
            <div className="min-w-0">
              <span className="text-xs text-muted-foreground">Job title · Job level</span>
              <div className="mt-0.5 text-base sm:text-lg font-bold tracking-tight text-foreground [overflow-wrap:anywhere]">
                {displayRoleName}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                Job family: {functionalAreaName}
              </p>
            </div>

            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 border-t border-border/70 pt-3">
              <div className="min-w-0">
                <span className="block text-xs text-muted-foreground">Positions &amp; Grade</span>
                <span className="mt-0.5 block text-xs sm:text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                  {resources} · {gradeCodesSummary}
                </span>
              </div>
              <div className="min-w-0">
                <span className="block text-xs text-muted-foreground">Work Arrangement</span>
                <span className="mt-0.5 block text-xs sm:text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                  {workArrangement || 'Not specified'}
                </span>
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-foreground">Standard job description</h3>
              <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground whitespace-pre-line [overflow-wrap:anywhere]">
                {standardJdSummary}
              </p>
            </div>

            <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-1">
              <h3 className="text-xs font-semibold text-foreground">
                {jd?.additionalTextLabel ?? 'The need and additions to the job description'}
              </h3>
              <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground whitespace-pre-wrap [overflow-wrap:anywhere]">
                {description || 'No additional notes provided.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Scoring weights (left) + Budget details (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch print:grid-cols-2 print:items-stretch">
        {/* Left: Scoring weights */}
        <section
          aria-labelledby={scoringHeadingId}
          data-testid="scoring-weights"
          className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card print:overflow-visible print:break-inside-avoid"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/10 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <PieChart className="size-4 shrink-0 text-foreground/80" aria-hidden="true" />
              <h2 id={scoringHeadingId} className="text-sm font-semibold text-foreground">
                Scoring weights
              </h2>
              {scoring && scoring.pillars.length > 0 && (
                <span className="inline-flex items-center rounded-full border border-border bg-background/80 px-2.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                  Total {scoring.totalPct}%
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditStep(2)}
              className="h-8 gap-1.5 rounded-lg bg-card px-3 text-xs print:hidden"
            >
              <Edit2 className="size-3.5" aria-hidden="true" />
              <span>Edit in Brain</span>
            </Button>
          </div>

          <div className="flex flex-1 flex-col justify-center p-4 sm:p-5">
            {scoring && scoring.pillars.length > 0 ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <ReviewScoringDonut scoring={scoring} />
                <div className="min-w-0 flex-1 overflow-x-auto print:overflow-visible">
                  <table role="table" className="w-full text-left text-xs tabular-nums">
                    <thead role="rowgroup" className="border-b border-border text-muted-foreground">
                      <tr role="row">
                        <th role="columnheader" scope="col" className="py-2 pr-2 font-medium">
                          Pillar
                        </th>
                        <th role="columnheader" scope="col" className="whitespace-nowrap px-2 py-2 font-medium text-right">
                          Job family
                        </th>
                        <th role="columnheader" scope="col" className="whitespace-nowrap px-2 py-2 font-medium text-right">
                          FLEXIS
                        </th>
                        <th role="columnheader" scope="col" className="whitespace-nowrap py-2 pl-2 font-medium text-right">
                          Requested
                        </th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="divide-y divide-border/70">
                      {scoring.pillars.map((pillar, index) => (
                        <tr role="row" key={pillar.pillarCode}>
                          <th role="rowheader" scope="row" className="py-2 pr-2 font-medium text-foreground">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={cn(
                                  'size-2 shrink-0 rounded-xs',
                                  PILLAR_PALETTE[index % PILLAR_PALETTE.length].dot,
                                )}
                                aria-hidden="true"
                              />
                              <span className="[overflow-wrap:anywhere]">{pillar.pillarName}</span>
                            </span>
                          </th>
                          <td role="cell" className="px-2 py-2 text-right text-muted-foreground">
                            {pillar.familyWeight}
                          </td>
                          <td role="cell" className="px-2 py-2 text-right text-muted-foreground">
                            <WeightReason
                              label={pillar.pillarName}
                              reason={pillar.flexisReason}
                              value={pillar.flexisWeight}
                            />
                          </td>
                          <td
                            role="cell"
                            className={cn(
                              'py-2 pl-2 text-right text-foreground',
                              pillar.weightPct !== pillar.familyWeight && 'font-bold',
                            )}
                          >
                            {pillar.weightPct}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : fallbackScoringPanel ? (
              <div className="min-w-0 space-y-3">{fallbackScoringPanel}</div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Scoring weights aren&apos;t set up for this job family yet.
              </p>
            )}
          </div>
        </section>

        {/* Right: Budget details */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card print:overflow-visible print:break-inside-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-secondary px-4 py-3 text-white sm:px-5 dark:border-b dark:border-border">
            <div className="flex min-w-0 items-center gap-2">
              <Wallet className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">Budget details</h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditStep(3)}
              className="h-8 gap-1.5 rounded-lg border-white/25 bg-white/10 px-3 text-xs text-white hover:bg-white/20 hover:text-white print:hidden"
            >
              <Edit2 className="size-3.5" aria-hidden="true" />
              <span>Edit in Budget</span>
            </Button>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCovered ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  )}
                  <h3 className="text-xs sm:text-sm font-semibold text-foreground">Budget availability</h3>
                </div>
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums',
                    isCovered
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                  )}
                >
                  {budget?.fundingType === 'UNBUDGETED'
                    ? 'Unbudgeted'
                    : coveragePct !== null
                      ? `Covered (${coveragePct}%)`
                      : 'Not linked'}
                </span>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
                <div className="min-w-0 rounded-xl border border-border/80 bg-card px-3 py-2.5">
                  <span className="block text-[11px] text-muted-foreground">Available Free Budget</span>
                  <span className="mt-0.5 block text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                    {formatFilsToAed(availableFreeMinor)}
                  </span>
                </div>
                <div className="min-w-0 rounded-xl border border-border/80 bg-card px-3 py-2.5">
                  <span className="block text-[11px] text-muted-foreground">Required Budget</span>
                  <span className="mt-0.5 block text-sm font-semibold text-foreground tabular-nums [overflow-wrap:anywhere]">
                    {budget?.cost ? formatFilsToAed(requestedAmountMinor) : 'Not calculated'}
                  </span>
                </div>
                <div className="min-w-0 rounded-xl border border-border/80 bg-card px-3 py-2.5">
                  <span className="block text-[11px] text-muted-foreground">Shortfall Budget</span>
                  <span
                    className={cn(
                      'mt-0.5 block text-sm font-semibold tabular-nums [overflow-wrap:anywhere]',
                      shortfallMinor > 0 ? 'text-destructive' : 'text-foreground',
                    )}
                  >
                    {formatFilsToAed(shortfallMinor)}
                  </span>
                </div>
                <div className="min-w-0 rounded-xl border border-border/80 bg-card px-3 py-2.5">
                  <span className="block text-[11px] text-muted-foreground">Remaining Buffer</span>
                  <span
                    className={cn(
                      'mt-0.5 block text-sm font-semibold tabular-nums [overflow-wrap:anywhere]',
                      remainingBufferMinor > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-foreground',
                    )}
                  >
                    {remainingBufferMinor > 0 ? `+${formatFilsToAed(remainingBufferMinor)}` : formatFilsToAed(0)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground [overflow-wrap:anywhere]">
                    Grades: {gradesFormatted} · {budgetTypeLabel}
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {utilizationPct}% utilized
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      shortfallMinor > 0 ? 'bg-amber-500' : 'bg-primary',
                    )}
                    style={{ width: `${Math.min(100, Math.max(0, utilizationPct))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">
                Selected Budget Lines ({linesList.length})
              </div>
              {linesList.length > 0 ? (
                <ul className="space-y-2">
                  {linesList.map((line) => (
                    <li
                      key={line.budgetLineId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground">{line.code}</div>
                        <div className="text-muted-foreground [overflow-wrap:anywhere]">{line.name}</div>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatFilsToAed((line.availableMinor ?? 0) + (line.reservedMinor ?? 0))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5 text-xs text-muted-foreground">
                  {budget?.fundingType === 'UNBUDGETED'
                    ? 'This request is unbudgeted.'
                    : 'No budget line selected.'}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Brain parameters & original request */}
      <section className="w-full overflow-hidden rounded-2xl border border-border bg-card print:overflow-visible print:break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <SlidersHorizontal className="size-4 shrink-0 text-foreground/80" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Brain parameters &amp; original request</h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditStep(2)}
            className="h-8 gap-1.5 rounded-lg bg-card px-3 text-xs print:hidden"
          >
            <Edit2 className="size-3.5" aria-hidden="true" />
            <span>Edit Brain answers</span>
          </Button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <dl className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-4 border-b border-border/70 pb-4 text-xs">
            <div className="min-w-0">
              <dt className="text-muted-foreground">Job family</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                {functionalAreaName}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Time to start</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                {timeToStart}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-muted-foreground">Budget type</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                {budgetTypeLabel}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-2.5">
            {brainItems.map((item) => {
              const ParamIcon = BRAIN_PARAM_ICONS[item.key] ?? SlidersHorizontal;
              return (
                <div
                  key={item.key}
                  className="flex min-w-0 items-start gap-2.5 rounded-xl border border-border/80 bg-muted/20 px-3.5 py-2.5"
                >
                  <ParamIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                      <span>{item.label}</span>
                      {item.profileTag && <span>· {item.profileTag}</span>}
                    </div>
                    <div className="mt-0.5 text-xs sm:text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                      {item.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

/** Builds structured Brain parameter tiles from answers, duration, and profile state. */
export function buildReviewBrainItems({
  answers,
  profile,
  formattedDuration,
  resolveAnswer,
}: {
  answers: Record<AnswerKey, ChosenAnswer | null>;
  profile?: JobProfileSummary | null;
  formattedDuration: string | null;
  resolveAnswer: (key: AnswerKey, chosen: ChosenAnswer | null) => string;
}) {
  return BRAIN_QUESTIONS.map((key) => {
    const profileTag =
      profile && key === 'level'
        ? profile.changed?.includes('LEVEL')
          ? 'Changed'
          : 'Profile'
        : profile && key === 'location'
          ? profile.changed?.includes('LOCATION')
            ? 'Changed'
            : 'Profile'
          : null;

    return {
      key,
      label: ANSWER_LABELS[key],
      value: key === 'duration' ? (formattedDuration ?? resolveAnswer(key, answers[key])) : resolveAnswer(key, answers[key]),
      profileTag,
    };
  });
}
