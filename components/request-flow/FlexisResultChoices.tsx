'use client';

import { useId, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronDown, Route, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { personDisplayName } from '@/lib/request-flow/approval-steps';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type { AdviceMix, AdviceMixRow, MixParamCode, MixPick, RouteAdvice } from '@/lib/request-flow/types';
import { WeightReason } from './ScoringWeights';
import styles from './ReviewAdvice.module.css';
import weightStyles from './ScoringWeights.module.css';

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

function WeightDetails({ lines }: { lines: NonNullable<AdviceMixRow['lines']> }) {
  return (
    <details className={`rounded-lg bg-muted/40 px-3 ${weightStyles.comparison}`} data-metrics="2">
      <summary className="min-h-11 cursor-pointer py-3 font-medium">Show all the KSCR Weights</summary>
      {lines.map((line) => (
        <table role="table" key={line.lineId} className="mb-3 w-full text-left text-sm tabular-nums">
          <caption className="mb-2 text-left font-medium">{line.roleText}</caption>
          <thead role="rowgroup" className="border-b text-muted-foreground">
            <tr role="row">
              <th role="columnheader" scope="col">Pillar</th>
              <th role="columnheader" scope="col">Yours</th>
              <th role="columnheader" scope="col" className="bg-primary-tint px-2 text-foreground">FLEXIS</th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="divide-y divide-border">
            {line.yours.map((pillar) => {
              const proposal = line.flexis.find((item) => item.pillarCode === pillar.pillarCode);
              return <tr role="row" key={pillar.pillarCode}>
                <th role="rowheader" scope="row" className="py-2 pr-2 font-medium [overflow-wrap:anywhere]">
                  <span>{pillar.pillarName}</span>
                  <div className="mt-1.5 space-y-1 max-w-48" aria-hidden="true">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                      <div className="h-full rounded-full bg-foreground/65" style={{ width: `${Math.max(0, Math.min(100, pillar.weightPct))}%` }} />
                    </div>
                    {proposal && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div className="h-full rounded-full bg-primary-dark" style={{ width: `${Math.max(0, Math.min(100, proposal.weightPct))}%` }} />
                      </div>
                    )}
                  </div>
                </th>
                <td role="cell" className="py-2 pr-2">
                  <span aria-hidden="true" className={weightStyles.mobileLabel}>Yours</span>
                  <span className={weightStyles.value}>{pillar.weightPct}</span>
                </td>
                <td role="cell" className={proposal ? 'bg-primary-tint px-2 font-semibold [&_button]:font-semibold' : 'px-2'}>
                  <span aria-hidden="true" className={weightStyles.mobileLabel}>FLEXIS</span>
                  <span className={weightStyles.value}><WeightReason label={pillar.pillarName} reason={proposal?.reason ?? null} value={proposal?.weightPct ?? null} /></span>
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      ))}
    </details>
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
  const summary = mix?.summary;
  const finalRoute = advice.ranking.find(({ code }) => code === summary?.finalRouteCode);
  const stale = Boolean(mix?.stale || error?.stale);
  const locked = pending || Boolean(error);

  const keyRows = mix?.rows.filter((row) =>
    row.paramCode === 'ROUTE' || (row.paramCode === 'WEIGHTS' && row.lines?.length) ||
    (!row.same && row.flexis) || rowErrors[row.paramCode],
  ) ?? [];
  const hiddenCount = (mix?.rows.length ?? 0) - keyRows.length;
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

  return (
    <div className="min-w-0 space-y-5">
      {(error || stale) && <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        <span className="min-w-0 [overflow-wrap:anywhere]">{error?.message || 'Your answers changed. Get new advice.'}</span>
        <Button type="button" variant="outline" className="min-h-11" onClick={stale ? onRefresh : onRetry}>
          {stale ? 'Get new advice' : 'Reload saved choices'}
        </Button>
      </div>}
      {!stale && <section className={styles.decisionDashboard} aria-labelledby={`${noteId}-decision`}>
        <header className={styles.decisionHeader}>
          <div className="min-w-0 flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary-dark border border-border/60" aria-hidden="true">
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 id={`${noteId}-decision`} className="text-lg font-semibold tracking-tight [overflow-wrap:anywhere]">
                FLEXIS recommends {advice.recommended.name}
              </h2>
              {advice.headline && <p className="mt-1 max-w-prose text-sm [overflow-wrap:anywhere]">{advice.headline}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {decisionBadgeText && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground">
                <ShieldCheck className="size-3.5 text-primary-dark" aria-hidden="true" />
                {decisionBadgeText}
              </span>
            )}
            {advice.recommended.fitPct != null && (
              <span className="rounded-md bg-card/80 px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground border border-border/60">
                {advice.recommended.fitPct}% recommended fit
              </span>
            )}
          </div>
        </header>
        {advice.recommended.reasons.length > 0 && <details className="mx-4 border-b border-border sm:mx-5">
          <summary className={`${styles.disclosure} text-sm font-medium`}>Why this route<ChevronDown aria-hidden="true" /></summary>
          <ul className="max-w-prose list-disc space-y-1 pb-3 ps-5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
          </ul>
        </details>}

        <div data-testid="mix-summary" aria-live="polite" aria-busy={pending} className={styles.decisionContent}>
          {summary ? (
            <>
              <dl className={styles.decisionMetrics}>
                <div className="min-w-0 flex items-start gap-3.5 rounded-xl bg-muted/40 p-3.5 border border-border/70">
                  <FitGauge pct={finalFit} />
                  <div className="min-w-0 space-y-1.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Route className="size-3.5 shrink-0" aria-hidden="true" />Final route
                    </dt>
                    <dd className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{finalRouteName}</dd>
                    <dd className="text-xs font-medium tabular-nums text-muted-foreground">
                      {finalFit == null ? 'Fit not scored' : `${finalFit}% fit`}
                      {advice.askedRoute && finalRoute?.code !== advice.askedRoute && advice.asked?.name ? ` · Asked: ${advice.asked.name}` : ''}
                    </dd>
                  </div>
                </div>

                <div className="min-w-0 space-y-2 rounded-xl bg-muted/40 p-3.5 border border-border/70">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Wallet className="size-3.5 shrink-0" aria-hidden="true" />Request cost
                    </dt>
                    {hasCostChange && (
                      <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${costDelta < 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'}`}>
                        {costDelta < 0 ? <ArrowDownRight className="size-3" aria-hidden="true" /> : <ArrowUpRight className="size-3" aria-hidden="true" />}
                        {costDelta < 0 ? `-${formatFilsToAed(Math.abs(costDelta))}` : `+${formatFilsToAed(costDelta)}`}
                      </span>
                    )}
                  </div>
                  <dd className="text-lg font-semibold tabular-nums [overflow-wrap:anywhere]">{formatFilsToAed(finalAmount ?? previousAmount)}</dd>
                  {hasCostChange && <dd className="text-xs text-muted-foreground tabular-nums">Originally {formatFilsToAed(previousAmount)}</dd>}
                  {coveredPct !== null && (
                    <dd className="space-y-1 pt-0.5" aria-hidden="true">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div
                          className={`h-full rounded-full transition-[width] duration-200 ${summary.budgetEffect === 'SHORTFALL' ? 'bg-destructive' : 'bg-primary-dark'}`}
                          style={{ width: `${coveredPct}%` }}
                        />
                      </div>
                    </dd>
                  )}
                  <dd className={`${summary.budgetEffect === 'SHORTFALL' ? 'text-destructive font-medium' : 'text-muted-foreground'} text-xs [overflow-wrap:anywhere]`}>
                    {summary.budgetEffectText}
                  </dd>
                </div>
              </dl>

              <section className={styles.decisionApprovers} aria-labelledby={`${noteId}-approvers`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 id={`${noteId}-approvers`} className="text-sm font-semibold">Who will approve</h3>
                  {summary.approvers.length > 0 && (
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {summary.approvers.length} {summary.approvers.length === 1 ? 'stage' : 'stages'}
                    </span>
                  )}
                </div>
                {summary.approvers.length ? <ol className="relative mt-3 space-y-2.5">
                  {summary.approvers.map((step, index) => {
                    const name = personDisplayName(step.displayName);
                    return <li key={index} className="flex min-w-0 items-start gap-2.5 text-sm [overflow-wrap:anywhere]">
                      <span aria-hidden="true" className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-secondary text-white text-[11px] font-semibold tabular-nums">{index + 1}</span>
                      <div className="min-w-0">
                        <span className="font-medium text-foreground">{step.stepName}</span>
                        {name && <span className="block text-xs text-muted-foreground">{name}</span>}
                      </div>
                    </li>;
                  })}
                </ol> : <p className="mt-1.5 text-sm text-muted-foreground">Approvers haven’t been resolved.</p>}
              </section>
              {summary.gradeMessage && <p className={`${styles.decisionWarning} text-sm font-medium text-destructive [overflow-wrap:anywhere]`}>{summary.gradeMessage}</p>}
            </>
          ) : !error && (
            <p role="status" className="text-sm text-muted-foreground">
              {mix ? 'The request summary will appear when the choices are saved.' : 'Loading your FLEXIS choices…'}
            </p>
          )}
        </div>

        {rankedRoutes.length > 0 && (
          <div className={styles.decisionVisualRow} aria-label="Route fit comparison">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Route fit ranking</h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-xs bg-primary-dark" aria-hidden="true" />Final route</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-xs bg-foreground/45" aria-hidden="true" />Other routes</span>
              </div>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rankedRoutes.map((item) => {
                const disabled = Boolean(item.disabled) || isDisabled(item.code);
                const isFinal = item.code === finalRoute?.code;
                const isRecommended = item.code === advice.recommendedRoute;
                const isAsked = item.code === advice.askedRoute;
                const fit = item.fitPct != null && Number.isFinite(item.fitPct) ? Math.max(0, Math.min(100, item.fitPct)) : null;

                return (
                  <li
                    key={item.code}
                    className={`rounded-lg border px-3 py-2 text-xs transition-colors ${isFinal ? 'border-primary-dark/60 bg-primary-tint/50' : 'border-border bg-muted/25'} ${disabled ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-semibold text-foreground">{item.name}</span>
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
                    {(isFinal || isRecommended || isAsked || disabled) && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                        {isFinal && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#1E6B6A] dark:text-primary-light">
                            <CheckCircle2 className="size-3" aria-hidden="true" />Final
                          </span>
                        )}
                        {isRecommended && (
                          <span className="rounded bg-card px-1.5 py-0.2 font-medium text-foreground border border-border">
                            Recommended
                          </span>
                        )}
                        {isAsked && (
                          <span className="rounded bg-card px-1.5 py-0.2 font-medium text-muted-foreground border border-border">
                            Your ask
                          </span>
                        )}
                        {disabled && <span className="text-muted-foreground">Unavailable</span>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>}

      {mix && !stale && (
        <>
          <section aria-labelledby={`${noteId}-parameters`} className="min-w-0 rounded-xl border border-border bg-card @container/mix">
            <header className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-2.5 sm:px-5">
              <div>
                <h2 id={`${noteId}-parameters`} className="font-semibold">Brain parameters</h2>
                {hiddenCount > 0 && <p className="text-sm text-muted-foreground">{showAllRows ? 'All parameters' : 'Key parameters and suggested changes'}</p>}
              </div>
              <div className="flex flex-wrap gap-x-3">
                <Button type="button" variant="link" className={`min-h-11 px-0 ${styles.accentLink}`} disabled={locked} onClick={() => onPickAll('FLEXIS')}>Use all FLEXIS advice</Button>
                <Button type="button" variant="link" className={`min-h-11 px-0 ${styles.accentLink}`} disabled={locked} onClick={() => onPickAll('YOURS')}>Keep all my answers</Button>
              </div>
            </header>

            <table id={`${noteId}-comparison`} role="table" aria-labelledby={`${noteId}-parameters`} className="block w-full table-fixed text-left text-sm @min-[42rem]/mix:table">
              <thead role="rowgroup" className="sr-only @min-[42rem]/mix:not-sr-only @min-[42rem]/mix:table-header-group">
                <tr role="row" className="border-y border-border bg-muted/50 text-muted-foreground">
                  <th role="columnheader" scope="col" className="w-[19%] px-4 py-3 font-medium">Parameter</th>
                  <th role="columnheader" scope="col" className="w-[24%] px-4 py-3 font-medium">Your request</th>
                  <th role="columnheader" scope="col" className="w-[28%] px-4 py-3 font-medium">FLEXIS advice</th>
                  <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Final</th>
                </tr>
              </thead>
              {(showAllRows ? mix.rows : keyRows).map((row) => {
                const hasProposal = !row.same && Boolean(row.flexis);
                return (
                  <tbody role="rowgroup" key={row.paramCode} className="block border-t border-border @min-[42rem]/mix:table-row-group @min-[42rem]/mix:first-of-type:border-t-0">
                    <tr role="row" className={`block space-y-2 px-4 py-3 @min-[42rem]/mix:table-row @min-[42rem]/mix:space-y-0 @min-[42rem]/mix:align-top ${hasProposal ? 'bg-primary-tint/25' : ''}`}>
                      <th role="rowheader" scope="row" className="block break-words text-left font-semibold @min-[42rem]/mix:table-cell @min-[42rem]/mix:p-4">{row.label}</th>
                      <td role="cell" className="block min-w-0 [overflow-wrap:anywhere] @min-[42rem]/mix:table-cell @min-[42rem]/mix:p-4">
                        <span className="mr-1.5 text-muted-foreground @min-[42rem]/mix:hidden">You:</span>{row.yours.text}
                        {row.yours.tag && <p className="text-xs text-muted-foreground @min-[42rem]/mix:mt-1">{row.yours.tag}</p>}
                      </td>
                      <td role="cell" className="block min-w-0 [overflow-wrap:anywhere] @min-[42rem]/mix:table-cell @min-[42rem]/mix:p-4">
                        <span className="mr-1.5 text-muted-foreground @min-[42rem]/mix:hidden">FLEXIS:</span>
                        {row.flexis?.text ?? <span className="text-muted-foreground">No change proposed</span>}
                        {row.paramCode === 'ROUTE' && row.flexis && !row.flexis.text.includes('%') && advice.recommended.fitPct != null && (
                          <p className="mt-1 tabular-nums text-muted-foreground">{advice.recommended.fitPct}% fit</p>
                        )}
                        {row.flexis?.reason && <p className="mt-1 text-muted-foreground">{row.flexis.reason}</p>}
                      </td>
                      <td role="cell" className="block min-w-0 space-y-1 [overflow-wrap:anywhere] @min-[42rem]/mix:table-cell @min-[42rem]/mix:p-4">
                        {row.same || !row.flexis ? <p>{row.yours.text} <span className="text-xs text-muted-foreground">· Same</span></p>
                          : <Choice row={row} pending={locked} onPick={onPick} />}
                        {row.paramCode === 'ROUTE' && (
                          <details>
                            <summary className="min-h-11 cursor-pointer py-3 font-medium underline-offset-4 hover:underline">Pick another route</summary>
                            <RadioGroup aria-label="Pick another route" value={row.pick === 'OTHER' ? finalRoute?.code ?? '' : ''} disabled={locked}
                              onValueChange={(code) => onPick('ROUTE', 'OTHER', code)} className="gap-1">
                              {advice.ranking.map((item) => {
                                const disabled = Boolean(item.disabled) || isDisabled(item.code);
                                return (
                                  <label key={item.code} className="flex min-h-11 items-center gap-2">
                                    <RadioGroupItem value={item.code} disabled={disabled} />
                                    <span>{item.name}{disabled ? ' · Not available here' : item.fitPct != null ? ` · ${item.fitPct}% fit` : ''}</span>
                                  </label>
                                );
                              })}
                            </RadioGroup>
                          </details>
                        )}
                        {row.paramCode === 'ROUTE' && row.pick === 'OTHER' && <p className="font-medium">{finalRoute?.name}</p>}
                        {rowErrors[row.paramCode] && <p role="alert" className="text-destructive">{rowErrors[row.paramCode]}</p>}
                      </td>
                    </tr>
                    {row.paramCode === 'WEIGHTS' && Boolean(row.lines?.length) && (
                      <tr role="row" className="block @min-[42rem]/mix:table-row">
                        <td role="cell" colSpan={4} className="block px-4 pb-3 @min-[42rem]/mix:table-cell">
                          <WeightDetails lines={row.lines ?? []} />
                        </td>
                      </tr>
                    )}
                  </tbody>
                );
              })}
            </table>
            {hiddenCount > 0 && (
              <div className="border-t border-border px-4 sm:px-5">
                <Button type="button" variant="link" className={`min-h-11 px-0 ${styles.accentLink}`} aria-controls={`${noteId}-comparison`}
                  aria-expanded={showAllRows} onClick={() => setShowAllRows((shown) => !shown)}>
                  {showAllRows ? 'Show key parameters' : `Show all ${mix.rows.length} parameters`}
                </Button>
              </div>
            )}
          </section>

          <p role="status" className="sr-only">{pending ? 'Saving your FLEXIS choices…' : ''}</p>
          {mix.noteShown && <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            <label htmlFor={noteId} className="text-sm font-semibold text-foreground">Note for approvers</label>
            <Textarea id={noteId} rows={3} maxLength={500} value={note} onChange={(event) => onNote(event.target.value)} />
          </div>}
        </>
      )}
    </div>
  );
}
