'use client';

import { AlertTriangle, Sparkles } from 'lucide-react';
import type { RequestAdviceMix } from '@/lib/request-flow/types';

interface FlexisAdviceSectionProps {
  mix: RequestAdviceMix;
  /** Approvers see the section open; requesters can open it themselves. */
  defaultOpen?: boolean;
}

/**
 * Revision 6, section 4 (V1, V2): the requester's answers, FLEXIS's advice and
 * the final request, with the overruled rows marked by words and an icon.
 */
export function FlexisAdviceSection({ mix, defaultOpen = false }: FlexisAdviceSectionProps) {
  return (
    <details
      open={defaultOpen}
      data-testid="flexis-advice-section"
      className="order-2 min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-primary" aria-hidden="true" />
        FLEXIS advice
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {mix.decisionText}
          {mix.takenText ? ` · ${mix.takenText}` : ''}
        </span>
      </summary>

      <div className="mt-4 space-y-4">
        {/* 1440 px: three columns */}
        <table className="hidden w-full border-collapse text-left text-sm sm:table">
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">Row</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Requester</th>
              <th scope="col" className="py-2 pr-3 font-semibold">FLEXIS advice</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Final</th>
              <th scope="col" className="py-2 font-semibold">Source</th>
            </tr>
          </thead>
          <tbody>
            {mix.rows.map((row, index) => (
              <tr key={`${row.label}-${index}`} className="border-b border-border/60 align-top">
                <th scope="row" className="py-2 pr-3 font-medium text-foreground">{row.label}</th>
                <td className="py-2 pr-3 text-muted-foreground">{row.requesterText}</td>
                <td className="py-2 pr-3 text-muted-foreground">{row.adviceText ?? '—'}</td>
                <td className="py-2 pr-3 font-medium text-foreground">{row.finalText}</td>
                <td className="py-2 text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    {row.overruled && (
                      <AlertTriangle className="size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    )}
                    {row.sourceText}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* 390 px: each row is a card */}
        <div className="space-y-2 sm:hidden">
          {mix.rows.map((row, index) => (
            <div key={`${row.label}-${index}`} className="rounded-lg border border-border p-3 text-sm">
              <p className="font-semibold text-foreground">{row.label}</p>
              <dl className="mt-1 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Requester</dt>
                  <dd className="text-foreground">{row.requesterText}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">FLEXIS advice</dt>
                  <dd className="text-foreground">{row.adviceText ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Final</dt>
                  <dd className="font-medium text-foreground">{row.finalText}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Source</dt>
                  <dd className="flex items-center gap-1 text-foreground">
                    {row.overruled && (
                      <AlertTriangle className="size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    )}
                    {row.sourceText}
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>

        <div className="space-y-1 text-sm">
          <p className="font-semibold text-foreground">{mix.decisionText}</p>
          {mix.fitText && <p className="text-muted-foreground">{mix.fitText}</p>}
          {mix.note && (
            <p className="text-muted-foreground">
              Note from the requester: <span className="text-foreground">{mix.note}</span>
            </p>
          )}
          {mix.reasons.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
              {mix.reasons.map((reason, index) => (
                <li key={`${reason}-${index}`}>{reason}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </details>
  );
}
