'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type { AdviceMix, AdviceMixRow, MixParamCode, MixPick, RouteAdvice } from '@/lib/request-flow/types';
import { WeightReason } from './ScoringWeights';

type Pick = (param: MixParamCode, pick: MixPick, otherRouteCode?: string) => void;
const suggestions: MixParamCode[] = ['SPEED', 'HOURS', 'SITUATION', 'DURATION', 'COST_BASIS', 'PEOPLE', 'WEIGHTS'];

function Choice({ row, pending, onPick }: { row: AdviceMixRow; pending: boolean; onPick: Pick }) {
  const id = useId();
  const yours = row.yours ?? row.yourValue;
  return (
    <RadioGroup aria-label={row.label} value={row.pick ?? 'FLEXIS'} disabled={pending || !row.choosable}
      className="flex flex-wrap gap-1" onValueChange={(value) => { if (value === 'YOURS' || value === 'FLEXIS') onPick(row.param, value); }}>
      {(['YOURS', 'FLEXIS'] as const).filter((pick) => row.param !== 'ROUTE' || pick !== 'YOURS' || Boolean(yours)).map((pick) => (
        <label key={pick} htmlFor={`${id}-${pick}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
          <RadioGroupItem id={`${id}-${pick}`} value={pick} />
          {pick === 'YOURS' ? 'Yours' : 'FLEXIS'}
        </label>
      ))}
    </RadioGroup>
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
  const route = mix?.rows.find(({ param }) => param === 'ROUTE');
  const proposalRows = suggestions.flatMap((param) => mix?.rows.filter((row) =>
    row.param === param && (row.choosable || (param === 'WEIGHTS' && row.lines?.length))
  ) ?? []);
  const summary = mix?.summary;
  const rowError = (param: MixParamCode) => rowErrors[param] && <p role="alert" className="text-sm text-destructive">{rowErrors[param]}</p>;

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-labelledby="flexis-route">
        <h2 id="flexis-route" className="font-semibold">FLEXIS recommends {advice.recommended.name}</h2>
        {advice.recommended.fitPct != null && <p className="text-sm font-medium">{advice.recommended.fitPct}% fit</p>}
        {advice.headline && <p className="text-sm">{advice.headline}</p>}
        {advice.recommended.reasons.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {advice.recommended.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
        </ul>}
        {route && (
          <>
            <p className="text-sm">Your choice: {route.finalText || route.yourText || advice.recommended.name}</p>
            <Choice row={route} pending={pending} onPick={onPick} />
            <details className="rounded-lg border border-border px-3">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Pick another route</summary>
              <RadioGroup aria-label="Pick another route" value={route.pick === 'OTHER' ? route.otherRouteCode ?? '' : ''} disabled={pending}
                onValueChange={(code) => onPick('ROUTE', 'OTHER', code)} className="gap-1 pb-2">
                {advice.ranking.map((item) => {
                  const disabled = Boolean(item.disabled) || isDisabled(item.code);
                  return (
                    <label key={item.code} className="flex min-h-11 items-center gap-2 text-sm">
                      <RadioGroupItem value={item.code} aria-label={item.name} disabled={disabled} />
                      <span>{item.name}{disabled ? ' · Not available here' : item.fitPct != null ? ` · ${item.fitPct}% fit` : ''}</span>
                    </label>
                  );
                })}
              </RadioGroup>
            </details>
            {rowError('ROUTE')}
          </>
        )}
      </section>
      {error ? <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
        <span>{error}</span><Button type="button" variant="outline" className="min-h-11" onClick={onRefresh}>Get new advice</Button>
      </div> : !mix ? <p role="status" className="text-sm text-muted-foreground">Loading your FLEXIS choices…</p> : null}
      {mix && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="link" className="min-h-11 px-1" disabled={pending} onClick={() => onPickAll('FLEXIS')}>Use all FLEXIS advice</Button>
            <Button type="button" variant="link" className="min-h-11 px-1" disabled={pending} onClick={() => onPickAll('YOURS')}>Keep all my answers</Button>
          </div>
          {proposalRows.length === 0 && <p className="text-sm text-muted-foreground">FLEXIS suggests no other changes.</p>}
          {proposalRows.map((row) => (
            <article key={row.param} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold">{row.label}</h3>
              {row.param === 'WEIGHTS' ? (
                row.lines?.filter((line) => line.flexis.length > 0).map((line) => (
                  <div key={line.lineId} className="space-y-2">
                    {(row.lines?.length ?? 0) > 1 && <h4 className="text-sm font-medium">{line.roleText}</h4>}
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-muted-foreground"><tr><th scope="col">Pillar</th><th scope="col">Yours</th><th scope="col">FLEXIS</th></tr></thead>
                      <tbody className="divide-y divide-border">
                        {line.yours.map((pillar) => {
                          const recommended = line.flexis.find((item) => item.pillarCode === pillar.pillarCode);
                          return <tr key={pillar.pillarCode}>
                            <th scope="row" className="py-2 pr-2 font-medium">{pillar.pillarName}</th>
                            <td className="py-2 pr-2">{pillar.weightPct}</td>
                            <td><WeightReason label={pillar.pillarName} reason={recommended?.reason ?? null} value={recommended?.weightPct ?? null} /></td>
                          </tr>;
                        })}
                      </tbody>
                    </table>
                  </div>
                ))
              ) : (
                <>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-muted-foreground">You</dt><dd className="font-medium">{row.yourText || row.yours || '—'}</dd></div>
                    <div><dt className="text-muted-foreground">FLEXIS</dt><dd className="font-medium">{row.adviceText ?? row.flexis ?? '—'}</dd></div>
                  </dl>
                  {row.reason && <details className="text-sm text-muted-foreground">
                    <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">Why FLEXIS suggests this</summary>
                    <p>{row.reason}</p>
                  </details>}
                </>
              )}
              <Choice row={row} pending={pending} onPick={onPick} />
              {rowError(row.param)}
            </article>
          ))}
          <section aria-live="polite" data-testid="mix-summary" className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
            <h3 className="font-semibold">Request summary</h3>
            {summary ? (
              <>
                <p>Fit for this route: {summary.finalRouteFitPct == null ? 'Not scored' : `${summary.finalRouteFitPct}%`}</p>
                <p>Cost: {summary.costBeforeMinor != null && summary.costAfterMinor != null && summary.costBeforeMinor !== summary.costAfterMinor
                  ? `${formatFilsToAed(summary.costBeforeMinor)} → ${formatFilsToAed(summary.costAfterMinor)}`
                  : formatFilsToAed(summary.costAfterMinor ?? summary.costBeforeMinor)}</p>
                <p>{summary.budgetEffectText}</p>
                <h4 className="font-medium">Who will approve</h4>
                <ol className="space-y-1">{summary.approvalSteps.map((step, index) => <li key={index}>{step.name}{step.approverName ? ` · ${step.approverName}` : ''}</li>)}</ol>
              </>
            ) : <p className="text-muted-foreground">The summary will appear when the choices are saved.</p>}
          </section>
          {mix.noteShown && <div className="space-y-2">
            <label htmlFor={noteId} className="text-sm font-medium">Note for approvers</label>
            <Textarea id={noteId} rows={3} maxLength={500} value={note} onChange={(event) => onNote(event.target.value)} />
          </div>}
        </>
      )}
    </div>
  );
}
