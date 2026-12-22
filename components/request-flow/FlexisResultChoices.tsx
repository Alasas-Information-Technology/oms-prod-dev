'use client';

import { useId, useState } from 'react';
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, CheckCircle2, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { personDisplayName } from '@/lib/request-flow/approval-steps';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type { AdviceMix, AdviceMixRow, MixParamCode, MixPick, RouteAdvice } from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';
import { WeightReason } from './ScoringWeights';
import styles from './ReviewAdvice.module.css';

function FitGauge({ pct }: { pct: number | null | undefined }) {
  const valid = pct != null && Number.isFinite(pct);
  const clamped = valid ? Math.max(0, Math.min(100, pct)) : 0;
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex size-16 shrink-0 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 60 60" className="size-16 -rotate-90">
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-border"
        />
        {valid && (
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="text-primary-dark transition-[stroke-dashoffset] duration-300"
          />
        )}
      </svg>
      <span className="absolute text-xs font-bold tabular-nums text-foreground">
        {valid ? `${Math.round(clamped)}%` : '—'}
      </span>
    </div>
  );
}

type Pick = (param: MixParamCode, pick: MixPick, otherRouteCode?: string) => void;

function Choice({ row, pending, onPick }: { row: AdviceMixRow; pending: boolean; onPick: Pick }) {
  const id = useId();
  const choices = row.paramCode === 'ROUTE' && !row.yours.value ? (['FLEXIS'] as const) : (['YOURS', 'FLEXIS'] as const);

  return (
    <RadioGroup aria-label={row.label} value={row.pick ?? ''} disabled={pending}
      className="flex flex-wrap gap-1.5" onValueChange={(value) => {
        if (value === 'YOURS' || value === 'FLEXIS') onPick(row.paramCode, value);
      }}>
      {choices.map((pick) => (
        <label key={pick} htmlFor={`${id}-${pick}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 text-sm hover:bg-muted/60 has-[[data-state=checked]]:border-foreground/60 has-[[data-state=checked]]:bg-primary-tint has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-foreground">
          <RadioGroupItem id={`${id}-${pick}`} value={pick} />
          {pick === 'YOURS' ? 'Yours' : 'FLEXIS'}
        </label>
      ))}
    </RadioGroup>
  );
}

export function FlexisResultChoices({ advice, mix, pending, error, rowErrors, note, onNote, onPick, onPickAll, onRefresh, onRetry, isDisabled }: {
  advice: RouteAdvice;
  mix: AdviceMix | null;
  pending: boolean;
  error: { message: string; stale: boolean } | null;
  rowErrors: Partial<Record<MixParamCode, string>>;
  note: string;
  onNote: (value: string) => void;
  onPick: Pick;
  onPickAll: (pick: 'YOURS' | 'FLEXIS') => void;
  onRefresh: () => void;
  onRetry: () => void;
  isDisabled: (code: string) => boolean;
}) {
  const noteId = useId();
  const [showAllRows, setShowAllRows] = useState(false);
  const [showWeightsDetail, setShowWeightsDetail] = useState(true);
  const summary = mix?.summary;
  const finalRoute = advice.ranking.find(({ code }) => code === summary?.finalRouteCode);
  const stale = Boolean(mix?.stale || error?.stale);
  const locked = pending || Boolean(error);

  const keyRows = mix?.rows.filter((row) =>
    row.paramCode === 'ROUTE' || (row.paramCode === 'WEIGHTS' && row.lines?.length) ||
    (!row.same && row.flexis) || rowErrors[row.paramCode],
  ) ?? [];
  const hiddenCount = (mix?.rows.length ?? 0) - keyRows.length;
  const diffCount = mix?.rows.filter((row) => !row.same && Boolean(row.flexis)).length ?? 0;
  const visibleRows = showAllRows ? (mix?.rows ?? []) : keyRows;
  const parameterCards = visibleRows.filter((row) => row.paramCode !== 'WEIGHTS');
  const weightsRow = visibleRows.find((row) => row.paramCode === 'WEIGHTS')
    ?? mix?.rows.find((row) => row.paramCode === 'WEIGHTS');

  const finalRouteName = finalRoute?.name ?? (summary?.finalRouteCode === advice.recommendedRoute
    ? advice.recommended.name : summary?.finalRouteCode);
  const finalFit = summary?.finalRouteFitPct;
  const previousAmount = summary?.costBeforeMinor;
  const finalAmount = summary?.costAfterMinor;
  const hasCostChange = previousAmount != null && finalAmount != null && previousAmount !== finalAmount;
  const costDelta = hasCostChange ? finalAmount - previousAmount : 0;
  const effectiveAmount = finalAmount ?? previousAmount ?? 0;
  const shortfallMinor = summary?.shortfallMinor ?? 0;
  const coveredPct = effectiveAmount > 0
    ? Math.max(0, Math.min(100, Math.round(((effectiveAmount - Math.min(effectiveAmount, shortfallMinor)) / effectiveAmount) * 100)))
    : null;
  const decisionBadgeText = summary?.adviceDecision === 'FOLLOWED'
    ? 'Following FLEXIS'
    : summary?.adviceDecision === 'MIXED'
      ? 'Mixed with FLEXIS'
      : summary?.adviceDecision === 'OVERRIDDEN'
        ? 'Custom override'
        : null;
  const rankedRoutes = [...advice.ranking].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const topFinalRankItem = rankedRoutes.find((item) => item.code === finalRoute?.code) ?? rankedRoutes[0] ?? null;
  const otherRankedRoutes = rankedRoutes.filter((item) => item !== topFinalRankItem);

  return (
    <div className="min-w-0 space-y-5 print:space-y-4">
      {(error || stale) && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <span className="min-w-0 [overflow-wrap:anywhere]">{error?.message || 'Your answers changed. Get new advice.'}</span>
          <Button type="button" variant="outline" className="min-h-11 print:hidden" onClick={stale ? onRefresh : onRetry}>
            {stale ? 'Get new advice' : 'Reload saved choices'}
          </Button>
        </div>
      )}

      {!stale && (
        <section
          className={`${styles.decisionDashboard} rounded-2xl print:break-inside-avoid print:overflow-visible`}
          aria-labelledby={`${noteId}-decision`}
        >
          <header className={`${styles.decisionHeader} bg-primary/10 px-4 py-3.5 sm:px-5`}>
            <div className="min-w-0 flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-card text-primary-dark" aria-hidden="true">
                <Sparkles className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 id={`${noteId}-decision`} className="text-base sm:text-lg font-semibold tracking-tight text-foreground [overflow-wrap:anywhere]">
                  FLEXIS recommends {advice.recommended.name}
                </h2>
                {advice.headline && (
                  <p className="mt-0.5 max-w-prose text-xs sm:text-sm text-muted-foreground [overflow-wrap:anywhere]">
                    {advice.headline}
                  </p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {decisionBadgeText && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-card px-3 py-1 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  {decisionBadgeText}
                </span>
              )}
              {advice.recommended.fitPct != null && (
                <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                  {advice.recommended.fitPct}% recommended fit
                </span>
              )}
            </div>
          </header>

          {advice.recommended.reasons.length > 0 && (
            <details className="mx-4 border-b border-border sm:mx-5 print:open">
              <summary className={`${styles.disclosure} text-sm font-medium`}>
                Why this route<ChevronDown aria-hidden="true" className="print:hidden" />
              </summary>
              <ul className="max-w-prose list-disc space-y-1 pb-3 ps-5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
              </ul>
            </details>
          )}

          <div
            data-testid="mix-summary"
            aria-live="polite"
            aria-busy={pending}
            className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,0.95fr)] print:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,0.95fr)] print:gap-3"
          >
            {summary ? (
              <>
                {/* Left column: Final route + Request cost stacked */}
                <dl className="flex min-w-0 flex-col gap-3">
                  <div className="flex min-w-0 items-center gap-3.5 rounded-xl border border-border/80 bg-muted/20 p-3.5">
                    <FitGauge pct={finalFit} />
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-xs font-medium text-muted-foreground">Final route</dt>
                      <dd className="text-base sm:text-lg font-bold leading-snug text-foreground [overflow-wrap:anywhere]">
                        {finalRouteName}
                      </dd>
                      <dd className="text-xs font-medium tabular-nums text-muted-foreground [overflow-wrap:anywhere]">
                        {finalFit == null ? 'Fit not scored' : `${finalFit}% fit`}
                        {advice.askedRoute && finalRoute?.code !== advice.askedRoute && advice.asked?.name
                          ? ` · Asked: ${advice.asked.name}`
                          : ''}
                      </dd>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-2 rounded-xl border border-border/80 bg-muted/20 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <dt className="text-xs font-medium text-muted-foreground">Request cost</dt>
                      {hasCostChange && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            costDelta < 0
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {costDelta < 0 ? (
                            <ArrowDownRight className="size-3" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="size-3" aria-hidden="true" />
                          )}
                          {costDelta < 0
                            ? `-${formatFilsToAed(Math.abs(costDelta))}`
                            : `+${formatFilsToAed(costDelta)}`}
                        </span>
                      )}
                    </div>
                    <dd className="text-lg sm:text-xl font-bold tabular-nums text-foreground [overflow-wrap:anywhere]">
                      {formatFilsToAed(finalAmount ?? previousAmount)}
                    </dd>
                    <dd
                      className={`text-xs tabular-nums [overflow-wrap:anywhere] ${
                        summary.budgetEffect === 'SHORTFALL' ? 'font-medium text-destructive' : 'text-muted-foreground'
                      }`}
                    >
                      {hasCostChange ? `Originally ${formatFilsToAed(previousAmount)} · ` : ''}
                      {summary.budgetEffectText}
                    </dd>
                    {coveredPct !== null && (
                      <dd className="pt-0.5" aria-hidden="true">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                          <div
                            className={`h-full rounded-full transition-[width] duration-200 ${
                              summary.budgetEffect === 'SHORTFALL' ? 'bg-destructive' : 'bg-primary-dark'
                            }`}
                            style={{ width: `${coveredPct}%` }}
                          />
                        </div>
                      </dd>
                    )}
                  </div>
                </dl>

                {/* Middle column: Route fit ranking */}
                {rankedRoutes.length > 0 && (
                  <div
                    aria-label="Route fit comparison"
                    className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-muted/15 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-semibold text-foreground">Route fit ranking</h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-full bg-primary-dark" aria-hidden="true" />
                          Final route
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-full bg-foreground/45" aria-hidden="true" />
                          Other
                        </span>
                      </div>
                    </div>

                    {topFinalRankItem && (() => {
                      const fit =
                        topFinalRankItem.fitPct != null && Number.isFinite(topFinalRankItem.fitPct)
                          ? Math.max(0, Math.min(100, topFinalRankItem.fitPct))
                          : null;
                      const isFinal = topFinalRankItem.code === finalRoute?.code;
                      const isRecommended = topFinalRankItem.code === advice.recommendedRoute;
                      const isAsked = topFinalRankItem.code === advice.askedRoute;
                      const disabled = Boolean(topFinalRankItem.disabled) || isDisabled(topFinalRankItem.code);
                      const subtitleParts = [
                        isFinal ? 'Final' : null,
                        isRecommended ? 'Recommended' : null,
                        isAsked ? 'Your ask' : null,
                        disabled ? 'N/A' : null,
                      ].filter(Boolean);

                      return (
                        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <li
                            className={`col-span-full rounded-xl border px-3 py-2.5 text-xs ${
                              isFinal
                                ? 'border-primary-dark/60 bg-primary-tint/50'
                                : 'border-border bg-card'
                            } ${disabled ? 'opacity-60' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                                <span className="truncate font-semibold text-foreground">{topFinalRankItem.name}</span>
                                {subtitleParts.length > 0 && (
                                  <span className="rounded-md border border-border/80 bg-card px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    {subtitleParts.join(' · ')}
                                  </span>
                                )}
                              </div>
                              <span className="shrink-0 font-semibold tabular-nums text-foreground">
                                {fit != null ? `${fit}%` : '—'}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border" aria-hidden="true">
                              <div
                                className={`h-full rounded-full ${isFinal ? 'bg-primary-dark' : 'bg-foreground/45'}`}
                                style={{ width: `${fit ?? 0}%` }}
                              />
                            </div>
                          </li>

                          {otherRankedRoutes.map((item) => {
                            const itemDisabled = Boolean(item.disabled) || isDisabled(item.code);
                            const itemAsked = item.code === advice.askedRoute;
                            const itemRecommended = item.code === advice.recommendedRoute;
                            const itemFit =
                              item.fitPct != null && Number.isFinite(item.fitPct)
                                ? Math.max(0, Math.min(100, item.fitPct))
                                : null;
                            const meta = [
                              itemRecommended ? 'Recommended' : null,
                              itemAsked ? 'Your ask' : null,
                              itemDisabled ? 'N/A' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                            return (
                              <li
                                key={item.code}
                                className={`rounded-xl border border-border bg-card px-3 py-2 text-xs ${
                                  itemDisabled ? 'opacity-60' : ''
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="min-w-0 truncate font-medium text-foreground">
                                    {item.name}
                                    {meta && (
                                      <span className="font-normal text-muted-foreground"> · {meta}</span>
                                    )}
                                  </span>
                                  <span className="shrink-0 font-semibold tabular-nums text-muted-foreground">
                                    {itemFit != null ? `${itemFit}%` : '—'}
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border" aria-hidden="true">
                                  <div
                                    className="h-full rounded-full bg-foreground/45"
                                    style={{ width: `${itemFit ?? 0}%` }}
                                  />
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                  </div>
                )}

                {/* Right column: Who will approve */}
                <section className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-muted/15 p-3.5" aria-labelledby={`${noteId}-approvers`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 id={`${noteId}-approvers`} className="text-xs sm:text-sm font-semibold text-foreground">
                      Who will approve
                    </h3>
                    {summary.approvers.length > 0 && (
                      <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                        {summary.approvers.length} {summary.approvers.length === 1 ? 'stage' : 'stages'}
                      </span>
                    )}
                  </div>
                  {summary.approvers.length ? (
                    <ol className="space-y-2">
                      {summary.approvers.map((step, index) => {
                        const name = personDisplayName(step.displayName);
                        return (
                          <li
                            key={index}
                            className="flex min-w-0 items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-2 text-xs [overflow-wrap:anywhere]"
                          >
                            <span
                              aria-hidden="true"
                              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold tabular-nums text-white"
                            >
                              {index + 1}
                            </span>
                            <div className="min-w-0">
                              <span className="block font-semibold text-foreground">{step.stepName}</span>
                              {name && <span className="block text-[11px] text-muted-foreground">{name}</span>}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p className="text-xs text-muted-foreground">Approvers haven’t been resolved.</p>
                  )}
                </section>

                {summary.gradeMessage && (
                  <p className={`${styles.decisionWarning} col-span-full text-sm font-medium text-destructive [overflow-wrap:anywhere]`}>
                    {summary.gradeMessage}
                  </p>
                )}
              </>
            ) : (
              !error && (
                <p role="status" className="text-sm text-muted-foreground">
                  {mix ? 'The request summary will appear when the choices are saved.' : 'Loading your FLEXIS choices…'}
                </p>
              )
            )}
          </div>
        </section>
      )}

      {mix && !stale && (
        <>
          <section
            aria-labelledby={`${noteId}-parameters`}
            className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card print:overflow-visible print:break-inside-avoid"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-primary/10 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-start gap-2.5">
                <ArrowLeftRight className="mt-0.5 size-4 shrink-0 text-foreground/80" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id={`${noteId}-parameters`} className="text-sm sm:text-base font-semibold text-foreground">
                      Brain parameters
                    </h2>
                    <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                      {diffCount === 0
                        ? 'All match'
                        : `${diffCount} ${diffCount === 1 ? 'difference' : 'differences'}`}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {showAllRows ? `All ${mix.rows.length} parameters` : 'Key parameters and suggested changes'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <Button
                  type="button"
                  size="sm"
                  className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${styles.action}`}
                  disabled={locked}
                  onClick={() => onPickAll('FLEXIS')}
                >
                  Use all FLEXIS advice
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-9 rounded-lg bg-card px-3 text-xs font-medium"
                  disabled={locked}
                  onClick={() => onPickAll('YOURS')}
                >
                  Keep all my answers
                </Button>
              </div>
            </header>

            <div className="space-y-4 p-4 sm:p-5">
              {parameterCards.length > 0 && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-3">
                  {parameterCards.map((row, idx) => {
                    const hasProposal = !row.same && Boolean(row.flexis);
                    return (
                      <article
                        key={row.paramCode}
                        className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border bg-muted/15 p-3.5 print:break-inside-avoid"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs sm:text-sm font-semibold text-foreground">
                              {idx + 1}. {row.label}
                            </h3>
                            <span
                              className={cn(
                                'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                                hasProposal
                                  ? 'border border-destructive/30 bg-destructive/10 text-destructive'
                                  : 'border border-border bg-card text-muted-foreground',
                              )}
                            >
                              {hasProposal ? 'Differs' : 'Same'}
                            </span>
                          </div>

                          {hasProposal ? (
                            <RadioGroup
                              aria-label={row.label}
                              value={row.pick ?? ''}
                              disabled={locked}
                              onValueChange={(value) => {
                                if (value === 'YOURS' || value === 'FLEXIS') onPick(row.paramCode, value);
                              }}
                              className="grid grid-cols-2 gap-2"
                            >
                              <label
                                htmlFor={`${noteId}-${row.paramCode}-YOURS`}
                                className={cn(
                                  'flex min-h-11 min-w-0 cursor-pointer flex-col justify-between gap-1 rounded-xl border bg-card p-2.5 text-left text-xs transition-colors',
                                  row.pick === 'YOURS'
                                    ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                    : 'border-border hover:bg-muted/50',
                                )}
                              >
                                <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                  <RadioGroupItem id={`${noteId}-${row.paramCode}-YOURS`} value="YOURS" aria-label="Yours" />
                                  <span>Yours</span>
                                </span>
                                <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
                                  {row.yours.text}
                                </span>
                                {row.yours.tag && (
                                  <span className="text-[11px] text-muted-foreground">{row.yours.tag}</span>
                                )}
                              </label>

                              <label
                                htmlFor={`${noteId}-${row.paramCode}-FLEXIS`}
                                className={cn(
                                  'flex min-h-11 min-w-0 cursor-pointer flex-col justify-between gap-1 rounded-xl border bg-card p-2.5 text-left text-xs transition-colors',
                                  row.pick === 'FLEXIS'
                                    ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                    : 'border-border hover:bg-muted/50',
                                )}
                              >
                                <span className="flex items-center gap-1.5 text-[11px] font-medium text-primary-dark dark:text-primary">
                                  <RadioGroupItem id={`${noteId}-${row.paramCode}-FLEXIS`} value="FLEXIS" aria-label="FLEXIS" />
                                  <span>FLEXIS</span>
                                </span>
                                <span className="font-semibold text-foreground [overflow-wrap:anywhere]">
                                  {row.flexis?.text}
                                </span>
                                {row.paramCode === 'ROUTE' &&
                                  row.flexis &&
                                  !row.flexis.text.includes('%') &&
                                  advice.recommended.fitPct != null && (
                                    <span className="text-[11px] tabular-nums text-primary-dark dark:text-primary">
                                      {advice.recommended.fitPct}% fit
                                    </span>
                                  )}
                              </label>
                            </RadioGroup>
                          ) : (
                            <div className="rounded-xl border border-border/80 bg-card px-3 py-2.5 text-xs">
                              <div className="font-semibold text-foreground [overflow-wrap:anywhere]">
                                {row.yours.text}
                                <span className="ml-1.5 font-normal text-muted-foreground">· Same</span>
                              </div>
                              {row.yours.tag && (
                                <p className="mt-0.5 text-[11px] text-muted-foreground">{row.yours.tag}</p>
                              )}
                            </div>
                          )}

                          {row.flexis?.reason && (
                            <p className="text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                              {row.flexis.reason}
                            </p>
                          )}

                          {row.paramCode === 'ROUTE' && row.pick === 'OTHER' && (
                            <p className="text-xs font-medium text-foreground">
                              Selected route: <span className="font-semibold">{finalRoute?.name}</span>
                            </p>
                          )}
                          {rowErrors[row.paramCode] && (
                            <p role="alert" className="text-xs text-destructive">
                              {rowErrors[row.paramCode]}
                            </p>
                          )}
                        </div>

                        {row.paramCode === 'ROUTE' && (
                          <details className="pt-1 text-xs print:hidden">
                            <summary className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline">
                              <ArrowLeftRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                              <span>Pick another route</span>
                            </summary>
                            <RadioGroup
                              aria-label="Pick another route"
                              value={row.pick === 'OTHER' ? finalRoute?.code ?? '' : ''}
                              disabled={locked}
                              onValueChange={(code) => onPick('ROUTE', 'OTHER', code)}
                              className="mt-2 gap-1"
                            >
                              {advice.ranking.map((item) => {
                                const disabled = Boolean(item.disabled) || isDisabled(item.code);
                                return (
                                  <label key={item.code} className="flex min-h-9 items-center gap-2 text-xs">
                                    <RadioGroupItem value={item.code} disabled={disabled} />
                                    <span>
                                      {item.name}
                                      {disabled
                                        ? ' · Not available here'
                                        : item.fitPct != null
                                          ? ` · ${item.fitPct}% fit`
                                          : ''}
                                    </span>
                                  </label>
                                );
                              })}
                            </RadioGroup>
                          </details>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Scoring weights sub-card (always rendered cleanly inside Brain parameters when available) */}
              {weightsRow && (
                <div className="overflow-hidden rounded-xl border border-border bg-card print:break-inside-avoid">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/20 px-4 py-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span className="font-semibold text-foreground">
                        Scoring weights:{' '}
                        <span className="font-normal text-muted-foreground">
                          {weightsRow.same || !weightsRow.flexis
                            ? `${weightsRow.yours.text} · No change proposed`
                            : `${weightsRow.yours.text} vs ${weightsRow.flexis.text}`}
                        </span>
                      </span>
                      <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {weightsRow.same || !weightsRow.flexis ? 'Yours · Same' : 'Differs'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs print:hidden">
                      {!weightsRow.same && weightsRow.flexis && (
                        <Choice row={weightsRow} pending={locked} onPick={onPick} />
                      )}
                      {Boolean(weightsRow.lines?.length) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowWeightsDetail((v) => !v)}
                          className="h-8 gap-1 px-2 text-xs font-medium text-foreground"
                        >
                          <ChevronDown
                            className={cn('size-3.5 transition-transform', showWeightsDetail && 'rotate-180')}
                            aria-hidden="true"
                          />
                          <span>Show all the KSCR Weights</span>
                        </Button>
                      )}
                      {hiddenCount > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-controls={`${noteId}-comparison`}
                          aria-expanded={showAllRows}
                          onClick={() => setShowAllRows((shown) => !shown)}
                          className="h-8 gap-1 px-2 text-xs font-medium text-foreground"
                        >
                          <ChevronDown
                            className={cn('size-3.5 transition-transform', showAllRows && 'rotate-180')}
                            aria-hidden="true"
                          />
                          <span>{showAllRows ? 'Show key parameters' : `Show all ${mix.rows.length} parameters`}</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {rowErrors.WEIGHTS && (
                    <p role="alert" className="px-4 py-2 text-xs text-destructive">
                      {rowErrors.WEIGHTS}
                    </p>
                  )}

                  {Boolean(weightsRow.lines?.length) && (
                    <div className={cn('border-t border-border p-4', !showWeightsDetail && 'hidden print:block')}>
                      {(weightsRow.lines ?? []).map((line) => (
                        <div key={line.lineId} className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">{line.roleText}</span>
                            <span className="tabular-nums">
                              Total 100% · {line.yours.length} {line.yours.length === 1 ? 'Pillar' : 'Pillars'}
                            </span>
                          </div>
                          <div className="overflow-x-auto print:overflow-visible">
                            <table role="table" className="w-full text-left text-xs tabular-nums">
                              <thead role="rowgroup" className="border-b border-border text-muted-foreground">
                                <tr role="row">
                                  <th role="columnheader" scope="col" className="py-2 pr-3 font-medium">
                                    Pillar
                                  </th>
                                  <th role="columnheader" scope="col" className="px-3 py-2 text-right font-medium">
                                    Yours
                                  </th>
                                  <th role="columnheader" scope="col" className="py-2 pl-3 text-right font-medium text-foreground">
                                    FLEXIS
                                  </th>
                                </tr>
                              </thead>
                              <tbody role="rowgroup" className="divide-y divide-border/70">
                                {line.yours.map((pillar) => {
                                  const proposal = line.flexis.find((item) => item.pillarCode === pillar.pillarCode);
                                  return (
                                    <tr role="row" key={pillar.pillarCode}>
                                      <th role="rowheader" scope="row" className="py-2.5 pr-3 font-medium text-foreground [overflow-wrap:anywhere]">
                                        <span>{pillar.pillarName}</span>
                                        <div className="mt-1.5 max-w-52 space-y-1" aria-hidden="true">
                                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                                            <div
                                              className="h-full rounded-full bg-primary-dark"
                                              style={{ width: `${Math.max(0, Math.min(100, (proposal ?? pillar).weightPct))}%` }}
                                            />
                                          </div>
                                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                                            <div
                                              className="h-full rounded-full bg-foreground/55"
                                              style={{ width: `${Math.max(0, Math.min(100, pillar.weightPct))}%` }}
                                            />
                                          </div>
                                        </div>
                                      </th>
                                      <td role="cell" className="px-3 py-2.5 text-right text-muted-foreground">
                                        {pillar.weightPct}
                                      </td>
                                      <td role="cell" className="py-2.5 pl-3 text-right font-semibold text-foreground [&_button]:font-semibold">
                                        <WeightReason
                                          label={pillar.pillarName}
                                          reason={proposal?.reason ?? null}
                                          value={proposal?.weightPct ?? pillar.weightPct}
                                        />
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!weightsRow && hiddenCount > 0 && (
                <div className="flex justify-end print:hidden">
                  <Button
                    type="button"
                    variant="link"
                    className={`min-h-9 px-0 text-xs ${styles.accentLink}`}
                    aria-controls={`${noteId}-comparison`}
                    aria-expanded={showAllRows}
                    onClick={() => setShowAllRows((shown) => !shown)}
                  >
                    {showAllRows ? 'Show key parameters' : `Show all ${mix.rows.length} parameters`}
                  </Button>
                </div>
              )}
            </div>
          </section>

          <p role="status" className="sr-only">
            {pending ? 'Saving your FLEXIS choices…' : ''}
          </p>
          {mix.noteShown && (
            <div className="space-y-2 rounded-2xl border border-border bg-card p-4 print:break-inside-avoid">
              <label htmlFor={noteId} className="text-sm font-semibold text-foreground">
                Note for approvers
              </label>
              <Textarea
                id={noteId}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => onNote(event.target.value)}
                className="bg-card"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
