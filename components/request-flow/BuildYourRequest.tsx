'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import type {
  AdviceMix,
  AdviceMixRow,
  MixParamCode,
  MixPick,
} from '@/lib/request-flow/types';

export interface BuildYourRequestRoute {
  code: string;
  name: string;
  disabled: boolean;
}

interface BuildYourRequestProps {
  mix: AdviceMix | null;
  routes: BuildYourRequestRoute[];
  pending: boolean;
  error: string;
  note: string;
  /** S1.6: a final value the server refused, shown next to its own row. */
  rowErrors?: Partial<Record<MixParamCode, string>>;
  onNoteChange: (value: string) => void;
  onPick: (param: MixParamCode, pick: MixPick, otherRouteCode?: string | null) => void;
  onPickAll: (pickAll: 'FLEXIS' | 'YOURS') => void;
  onGetNewAdvice?: () => void;
}

function ReasonDisclosure({ reason }: { reason: string | null }) {
  if (!reason) return null;
  return (
    <details className="mt-1 text-xs text-muted-foreground">
      <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 font-medium underline decoration-dotted underline-offset-2">
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Why</span>
      </summary>
      <p className="mt-1 max-w-xs leading-relaxed">{reason}</p>
    </details>
  );
}

function PickRadios({
  row,
  pending,
  onPick,
}: {
  row: AdviceMixRow;
  pending: boolean;
  onPick: BuildYourRequestProps['onPick'];
}) {
  if (!row.choosable) {
    return (
      <span className="text-sm text-muted-foreground" data-testid={`mix-same-${row.param}`}>
        Same
      </span>
    );
  }
  const options: Array<{ value: MixPick; label: string }> = [
    { value: 'YOURS', label: 'Yours' },
    { value: 'FLEXIS', label: 'FLEXIS' },
  ];
  return (
    <RadioGroup
      className="flex flex-wrap gap-3"
      value={row.pick ?? 'FLEXIS'}
      disabled={pending}
      aria-label={`${row.label}: who to follow`}
      onValueChange={(value) => onPick(row.param, value as MixPick)}
    >
      {options.map((option) => {
        const id = `mix-${row.param}-${option.value}`;
        return (
          <label
            key={option.value}
            htmlFor={id}
            className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm"
          >
            <RadioGroupItem id={id} value={option.value} />
            <span>{option.label}</span>
          </label>
        );
      })}
    </RadioGroup>
  );
}

function RoutePick({
  row,
  routes,
  pending,
  onPick,
}: {
  row: AdviceMixRow;
  routes: BuildYourRequestRoute[];
  pending: boolean;
  onPick: BuildYourRequestProps['onPick'];
}) {
  const [open, setOpen] = useState(false);
  const disabled = routes.filter((r) => r.disabled);
  return (
    <div className="space-y-2">
      <PickRadios row={row} pending={pending} onPick={onPick} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-[44px]"
        disabled={pending}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Pick another route
      </Button>
      {open && (
        <RadioGroup
          className="gap-1"
          value={row.pick === 'OTHER' ? row.otherRouteCode ?? '' : ''}
          disabled={pending}
          aria-label="Pick another route"
          onValueChange={(value) => onPick('ROUTE', 'OTHER', value)}
        >
          {routes.map((route) => {
            const id = `mix-route-other-${route.code}`;
            return (
              <label
                key={route.code}
                htmlFor={id}
                aria-disabled={route.disabled || undefined}
                className={`flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm ${
                  route.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
              >
                <RadioGroupItem id={id} value={route.code} disabled={route.disabled} />
                <span>{route.name}</span>
                {route.disabled && (
                  <span className="text-xs text-muted-foreground">Not available here</span>
                )}
              </label>
            );
          })}
        </RadioGroup>
      )}
      {disabled.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Routes marked not available here cannot be chosen.
        </p>
      )}
    </div>
  );
}

/**
 * Revision 6 X1: "Build your request", under the route panel on the advice
 * screen. Every pick is saved through the API; no client state is the source
 * of truth for the summary.
 */
export function BuildYourRequest({
  mix,
  routes,
  pending,
  error,
  note,
  rowErrors,
  onNoteChange,
  onPick,
  onPickAll,
  onGetNewAdvice,
}: BuildYourRequestProps) {
  if (!mix || mix.rows.length === 0) return null;

  const summary = mix.summary;
  const costChanged =
    summary?.costBeforeMinor != null &&
    summary?.costAfterMinor != null &&
    summary.costBeforeMinor !== summary.costAfterMinor;

  return (
    <section
      data-testid="build-your-request"
      aria-labelledby="build-your-request-title"
      className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <h2 id="build-your-request-title" className="text-sm font-bold uppercase tracking-wider text-foreground">
          Build your request
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            disabled={pending}
            data-testid="mix-all-flexis"
            onClick={() => onPickAll('FLEXIS')}
          >
            Use all FLEXIS advice
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            disabled={pending}
            data-testid="mix-all-yours"
            onClick={() => onPickAll('YOURS')}
          >
            Keep all my answers
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <span>{error}</span>
          {onGetNewAdvice && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[44px] border-destructive/40 text-destructive"
              onClick={onGetNewAdvice}
            >
              Get new advice
            </Button>
          )}
        </div>
      )}

      {/* 1440 px: a table */}
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">Row</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Your answer</th>
              <th scope="col" className="py-2 pr-3 font-semibold">FLEXIS advice</th>
              <th scope="col" className="py-2 font-semibold">Final</th>
            </tr>
          </thead>
          <tbody>
            {mix.rows.map((row) => (
              <tr key={row.param} className="border-b border-border/60 align-top">
                <th scope="row" className="py-3 pr-3 font-medium text-foreground">
                  {row.label}
                </th>
                <td className="py-3 pr-3 text-muted-foreground">{row.yourText}</td>
                <td className="py-3 pr-3 text-muted-foreground">
                  {row.adviceText ?? '—'}
                  <ReasonDisclosure reason={row.reason} />
                </td>
                <td className="py-3">
                  {row.param === 'ROUTE' ? (
                    <RoutePick row={row} routes={routes} pending={pending} onPick={onPick} />
                  ) : (
                    <PickRadios row={row} pending={pending} onPick={onPick} />
                  )}
                  {rowErrors?.[row.param] && (
                    <p role="alert" data-testid={`mix-row-error-${row.param}`} className="mt-1 max-w-xs text-xs font-medium text-destructive">
                      {rowErrors[row.param]}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 390 px: each row is a card */}
      <div className="space-y-3 md:hidden">
        {mix.rows.map((row) => (
          <div key={row.param} className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-sm font-semibold text-foreground">{row.label}</p>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">Your answer</dt>
                <dd className="font-medium text-foreground">{row.yourText}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">FLEXIS advice</dt>
                <dd className="font-medium text-foreground">{row.adviceText ?? '—'}</dd>
              </div>
            </dl>
            <ReasonDisclosure reason={row.reason} />
            {row.param === 'ROUTE' ? (
              <RoutePick row={row} routes={routes} pending={pending} onPick={onPick} />
            ) : (
              <PickRadios row={row} pending={pending} onPick={onPick} />
            )}
            {rowErrors?.[row.param] && (
              <p role="alert" data-testid={`mix-row-error-${row.param}`} className="text-xs font-medium text-destructive">
                {rowErrors[row.param]}
              </p>
            )}
          </div>
        ))}
      </div>

      <div aria-live="polite" data-testid="mix-summary" className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
        {summary ? (
          <>
            <p className="font-semibold text-foreground">
              Fit from FLEXIS advice for this route:{' '}
              {summary.finalRouteFitPct != null ? `${summary.finalRouteFitPct}%` : 'not scored'}
            </p>
            <p className="text-muted-foreground">
              Cost:{' '}
              {costChanged
                ? `${formatFilsToAed(summary.costBeforeMinor)} → ${formatFilsToAed(summary.costAfterMinor)}`
                : formatFilsToAed(summary.costAfterMinor ?? summary.costBeforeMinor)}
            </p>
            <p className="text-muted-foreground">{summary.budgetEffectText}</p>
            <div>
              <p className="text-muted-foreground">Who will approve</p>
              <ol className="mt-1 space-y-0.5">
                {summary.approvalSteps.map((step, index) => (
                  <li key={`${step.name}-${index}`} className="text-foreground">
                    {step.name}
                    {step.approverName ? ` · ${step.approverName}` : ''}
                  </li>
                ))}
              </ol>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">Save a pick to see the live summary.</p>
        )}
      </div>

      {mix.noteShown && (
        <div className="space-y-1">
          <label htmlFor="mix-approver-note" className="block text-sm font-medium text-foreground">
            Note for the approvers (optional, 500 characters)
          </label>
          <textarea
            id="mix-approver-note"
            data-testid="mix-approver-note"
            className="min-h-[80px] w-full rounded-lg border border-border bg-background p-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            maxLength={500}
            value={note}
            disabled={pending}
            onChange={(event) => onNoteChange(event.target.value)}
          />
        </div>
      )}
    </section>
  );
}
