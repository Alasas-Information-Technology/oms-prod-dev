'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { personDisplayName } from '@/lib/request-flow/approval-steps';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type { AdviceMix, AdviceMixRow, MixParamCode, MixPick, RouteAdvice } from '@/lib/request-flow/types';
import { WeightReason } from './ScoringWeights';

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
        <label key={pick} htmlFor={`${id}-${pick}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 text-sm hover:bg-muted/60 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
          <RadioGroupItem id={`${id}-${pick}`} value={pick} />
          {pick === 'YOURS' ? 'Yours' : 'FLEXIS'}
        </label>
      ))}
    </RadioGroup>
  );
}

function WeightDetails({ lines }: { lines: NonNullable<AdviceMixRow['lines']> }) {
  return (
    <details className="rounded-lg bg-muted/40 px-3">
      <summary className="min-h-11 cursor-pointer py-3 font-medium">Show the six</summary>
      {lines.map((line) => (
        <table key={line.lineId} className="mb-3 w-full text-left text-sm tabular-nums">
          <caption className="mb-2 text-left font-medium">{line.roleText}</caption>
          <thead className="border-b text-muted-foreground">
            <tr><th scope="col">Pillar</th><th scope="col">Yours</th><th scope="col" className="bg-primary-tint px-2 text-foreground">FLEXIS</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {line.yours.map((pillar) => {
              const proposal = line.flexis.find((item) => item.pillarCode === pillar.pillarCode);
              return <tr key={pillar.pillarCode}>
                <th scope="row" className="break-words py-2 pr-2 font-medium">{pillar.pillarName}</th>
                <td className="py-2 pr-2">{pillar.weightPct}</td>
                <td className={proposal ? 'bg-primary-tint px-2 font-semibold [&_button]:font-semibold' : 'px-2'}>
                  <WeightReason label={pillar.pillarName} reason={proposal?.reason ?? null} value={proposal?.weightPct ?? null} />
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      ))}
    </details>
  );
}

export function FlexisResultChoices({ advice, mix, pending, error, rowErrors, note, onNote, onPick, onPickAll, onRefresh, isDisabled }: {
  advice: RouteAdvice;
  mix: AdviceMix | null;
  pending: boolean;
  error: string;
  rowErrors: Partial<Record<MixParamCode, string>>;
  note: string;
  onNote: (value: string) => void;
  onPick: Pick;
  onPickAll: (pick: 'YOURS' | 'FLEXIS') => void;
  onRefresh: () => void;
  isDisabled: (code: string) => boolean;
}) {
  const noteId = useId();
  const summary = mix?.summary;
  const finalRoute = advice.ranking.find(({ code }) => code === summary?.finalRouteCode);
  const locked = pending;

  return (
    <div className="space-y-4">
      <Card className="gap-2 p-4 sm:p-5">
        <h2 className="font-semibold">FLEXIS recommends {advice.recommended.name}</h2>
        {advice.recommended.fitPct != null && <p className="text-sm font-medium tabular-nums">{advice.recommended.fitPct}% fit</p>}
        {advice.headline && <p className="max-w-prose text-sm">{advice.headline}</p>}
        {advice.recommended.reasons.length > 0 && <ul className="max-w-prose list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
        </ul>}
      </Card>

      {(error || mix?.stale) && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
        <span>{error || 'Your answers changed. Get new advice.'}</span>
        <Button type="button" variant="outline" className="min-h-11" onClick={onRefresh}>Get new advice</Button>
      </div>}
      {!mix && !error && <p role="status" className="text-sm text-muted-foreground">Loading your FLEXIS choices…</p>}

      {mix && !mix.stale && (
        <>
          <section aria-labelledby={`${noteId}-parameters`} className="min-w-0 rounded-xl border border-border bg-card">
            <header className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-2.5 sm:px-5">
              <h2 id={`${noteId}-parameters`} className="font-semibold">Brain parameters</h2>
              <div className="flex flex-wrap gap-x-3">
                <Button type="button" variant="link" className="min-h-11 px-0" disabled={locked} onClick={() => onPickAll('FLEXIS')}>Use all FLEXIS advice</Button>
                <Button type="button" variant="link" className="min-h-11 px-0" disabled={locked} onClick={() => onPickAll('YOURS')}>Keep all my answers</Button>
              </div>
            </header>

            <table role="table" aria-labelledby={`${noteId}-parameters`} className="block w-full table-fixed text-left text-sm sm:table">
              <thead role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
                <tr role="row" className="border-y border-border bg-muted/50 text-muted-foreground">
                  <th role="columnheader" scope="col" className="w-[19%] px-4 py-3 font-medium">Parameter</th>
                  <th role="columnheader" scope="col" className="w-[24%] px-4 py-3 font-medium">Your request</th>
                  <th role="columnheader" scope="col" className="w-[28%] px-4 py-3 font-medium">FLEXIS advice</th>
                  <th role="columnheader" scope="col" className="px-4 py-3 font-medium">Final</th>
                </tr>
              </thead>
              {mix.rows.map((row) => (
                <tbody role="rowgroup" key={row.paramCode} className="block border-t border-border sm:table-row-group sm:first-of-type:border-t-0">
                  <tr role="row" className="block space-y-2 px-4 py-3 sm:table-row sm:space-y-0 sm:align-top">
                    <th role="rowheader" scope="row" className="block break-words text-left font-semibold sm:table-cell sm:p-4">{row.label}</th>
                    <td role="cell" className="block min-w-0 break-words sm:table-cell sm:p-4">
                      <span className="mr-1.5 text-muted-foreground sm:hidden">You:</span>{row.yours.text}
                      {row.yours.tag && <p className="text-xs text-muted-foreground sm:mt-1">{row.yours.tag}</p>}
                    </td>
                    <td role="cell" className="block min-w-0 break-words sm:table-cell sm:p-4">
                      <span className="mr-1.5 text-muted-foreground sm:hidden">FLEXIS:</span>
                      {row.flexis?.text ?? <span className="text-muted-foreground">No change proposed</span>}
                      {row.paramCode === 'ROUTE' && row.flexis && !row.flexis.text.includes('%') && advice.recommended.fitPct != null && (
                        <p className="mt-1 tabular-nums text-muted-foreground">{advice.recommended.fitPct}% fit</p>
                      )}
                      {row.flexis?.reason && <p className="mt-1 text-muted-foreground">{row.flexis.reason}</p>}
                    </td>
                    <td role="cell" className="block min-w-0 space-y-1 break-words sm:table-cell sm:p-4">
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
                    <tr role="row" className="block sm:table-row">
                      <td role="cell" colSpan={4} className="block px-4 pb-3 sm:table-cell">
                        <WeightDetails lines={row.lines ?? []} />
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </section>

          <section aria-live="polite" data-testid="mix-summary" className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm" aria-busy={pending}>
            <h3 className="font-semibold">Request summary</h3>
            {summary ? (
              <>
                <p>Fit for this route: {summary.finalRouteFitPct == null ? 'Not scored' : `${summary.finalRouteFitPct}%`}</p>
                <p>Cost: {summary.costBeforeMinor != null && summary.costAfterMinor != null && summary.costBeforeMinor !== summary.costAfterMinor
                  ? `${formatFilsToAed(summary.costBeforeMinor)} → ${formatFilsToAed(summary.costAfterMinor)}`
                  : formatFilsToAed(summary.costAfterMinor ?? summary.costBeforeMinor)}</p>
                <p>{summary.budgetEffectText}</p>
                {summary.gradeMessage && <p className="font-medium text-destructive">{summary.gradeMessage}</p>}
                <h4 className="font-medium">Who will approve</h4>
                <ol className="space-y-1">{summary.approvers.map((step, index) => {
                  const name = personDisplayName(step.displayName);
                  return <li key={index}>{step.stepName}{name && ` · ${name}`}</li>;
                })}</ol>
              </>
            ) : <p className="text-muted-foreground">The summary will appear when the choices are saved.</p>}
          </section>
          <p role="status" className="sr-only">{pending ? 'Saving your FLEXIS choices…' : ''}</p>
          {mix.noteShown && <div className="space-y-2">
            <label htmlFor={noteId} className="text-sm font-medium">Note for approvers</label>
            <Textarea id={noteId} rows={3} maxLength={500} value={note} onChange={(event) => onNote(event.target.value)} />
          </div>}
        </>
      )}
    </div>
  );
}
