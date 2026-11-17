'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  getCatalog,
  getRequestPage,
  previewRoute,
  readApiError,
  requestAdvice,
  resubmitRoute,
  submitRoute,
} from '@/lib/request-flow/api';
import type {
  ContractRoute,
  RequestCatalog,
  RequestPage,
  RouteAdvice,
  RoutePreview,
  RouteSubmission,
} from '@/lib/request-flow/types';
import type { RouteScreen } from './types';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';
import { TextShimmer } from '../loading-ui/text-shimmer';
import LoaderMorphingBlob from '../ui/loader-morphing-blob';

function fitText(fit: number | null | undefined): string {
  return typeof fit === 'number' ? `${fit}%` : 'Not scored';
}

function FourFacts({
  startText,
  costModel,
  commitmentText,
  ownerTeamName,
}: {
  startText: string | null;
  costModel: string | null;
  commitmentText: string | null;
  ownerTeamName: string | null;
}) {
  const entries: Array<[string, string | null]> = [
    ['Time to start', startText],
    ['Cost model', costModel],
    ['Commitment', commitmentText],
    ['Handled by', ownerTeamName],
  ];
  return (
    <dl
      data-testid="advice-four-facts"
      className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-muted/40 p-3.5 rounded-xl border border-border"
    >
      {entries.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground font-medium">{label}</dt>
          <dd className="font-semibold text-foreground mt-0.5 truncate">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdviceScreen({ id, expectedVersion }: { id: string; expectedVersion: number }) {
  const router = useRouter();
  const editUrl = `/app/requests/${id}/edit`;
  const [attempt, setAttempt] = useState(0);
  const [catalog, setCatalog] = useState<RequestCatalog>();
  const [draft, setDraft] = useState<RequestPage | null>(null);
  const [advice, setAdvice] = useState<RouteAdvice>();
  const [screen, setScreen] = useState<RouteScreen>('analysing');

  const [selected, setSelected] = useState('');
  const [isSentBack, setIsSentBack] = useState(false);
  const [note, setNote] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [previews, setPreviews] = useState<Record<string, RoutePreview | null>>({});
  const [message, setMessage] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const submitKey = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const started = performance.now();

    async function analyse() {
      try {
        const [loadedDraft, routeCatalog] = await Promise.all([getRequestPage(id), getCatalog()]);
        if (controller.signal.aborted) return;
        setDraft(loadedDraft);
        setCatalog(routeCatalog);

        if (loadedDraft.status !== 'DRAFT' && loadedDraft.status !== 'SENT_BACK') {
          router.replace(`${editUrl}?adviceChanged=1`);
          return;
        }
        if (loadedDraft.status === 'SENT_BACK') {
          setIsSentBack(true);
        }

        let result: RouteAdvice | undefined;
        let failure = readApiError(null);
        try {
          result = await requestAdvice(id, controller.signal);
        } catch (error) {
          failure = readApiError(error);
        }

        // Smooth transition duration for analysis animation
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(0, 2000 - (performance.now() - started))),
        );
        if (controller.signal.aborted) return;

        if (result?.stale) {
          router.replace(`${editUrl}?adviceChanged=1`);
          return;
        }

        if (result) {
          setAdvice(result);
          setSelected(result.recommendedRoute);
          setScreen('advice');
        } else if (failure.status === 429 || failure.status === 503) {
          setRemaining(failure.retryAfterSeconds);
          setDeadline(Date.now() + failure.retryAfterSeconds * 1000);
          setMessage(
            failure.message ??
              (failure.status === 429
                ? 'Too many advice requests. You can wait or choose a route now.'
                : 'Advice is unavailable. Try again or choose a route yourself.'),
          );
          setScreen('unavailable');
        } else {
          setMessage(failure.message ?? 'Could not get advice. Return to Review and try again.');
          setScreen('error');
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('[AdviceScreen getRequestPage/getCatalog error]:', error);
        setMessage(readApiError(error).message ?? 'Could not load request. Return to Review and try again.');
        setScreen('error');
      }
    }

    void analyse();
    return () => controller.abort();
  }, [attempt, editUrl, expectedVersion, id, router]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  // Load preview for selected route
  const askedCode = advice?.askedRoute !== advice?.recommendedRoute ? advice?.askedRoute : null;
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const codes = new Set([selected, ...(askedCode ? [askedCode] : [])]);
    for (const code of codes) {
      void previewRoute(id, code, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setPreviews((cur) => ({ ...cur, [code]: result }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setPreviews((cur) => ({ ...cur, [code]: null }));
        });
    }
    return () => controller.abort();
  }, [askedCode, id, selected]);

  async function submit(code: string) {
    if (submitting.current || !previews[code]?.resolvable) return;
    submitting.current = true;
    setPending(true);
    setMessage('');
    setErrorCode(null);

    const decision: RouteSubmission['decision'] = !advice
      ? 'NO_ADVICE'
      : code === advice.recommendedRoute
        ? 'FOLLOW_ADVICE'
        : code === advice.askedRoute
          ? 'KEEP_ASKED'
          : 'CHOOSE_OTHER';

    const input: RouteSubmission = {
      expectedVersion,
      adviceId: advice?.adviceId ?? null,
      routeCode: code,
      decision,
      reason: decision === 'KEEP_ASKED' || decision === 'CHOOSE_OTHER' ? note.trim() || null : null,
    };

    const body = JSON.stringify(input);
    if (submitKey.current?.body !== body) submitKey.current = { body, key: crypto.randomUUID() };

    try {
      const result = isSentBack
        ? await resubmitRoute(id, input, submitKey.current.key)
        : await submitRoute(id, input, submitKey.current.key);
      router.replace(`/app/requests/${result.id}`);
    } catch (error) {
      const details = readApiError(error);
      setErrorCode(details.code);
      if (details.code === 'ADVICE_STALE' || details.code === 'DRAFT_VERSION_CONFLICT') {
        router.replace(`${editUrl}?adviceChanged=1`);
        return;
      }
      if (
        details.code === 'ROUTE_UNRESOLVED' ||
        details.code === 'BUDGET_NOT_AVAILABLE' ||
        details.code === 'BUDGET_PERIOD_MISSING'
      ) {
        setMessage(details.message ?? 'This route cannot be submitted with current budget allocations.');
      } else {
        setMessage(details.message ?? 'Could not submit your request. Try again.');
      }
      submitting.current = false;
      setPending(false);
    }
  }

  function choose(code: string) {
    setPreviews({});
    setSelected(code);
  }

  const routes = catalog?.routes ?? [];
  const route = routes.find((r) => r.routeCode === selected);
  const ranked = advice?.ranking.find((r) => r.code === selected);
  const recommended = selected === advice?.recommendedRoute;
  const asked = advice?.askedRoute !== advice?.recommendedRoute ? advice?.asked : null;
  const preview = previews[selected];
  const selectedFit = (recommended ? advice?.recommended.fitPct : ranked?.fitPct) ?? null;
  const reasons = recommended ? advice?.recommended.reasons : ranked?.reason ? [ranked.reason] : [];

  // Single requested cost across all routes (Spec 15.7)
  const requestedAmountMinor = draft?.budget?.cost?.requestedAmountMinor ?? 0;

  // B17 Check: Compare picked lines' expenseType with chosen route's fundingClass
  const lines = draft?.budget?.lines || [];
  const lineExpenseType = lines[0]?.expenseType || 'OPEX';
  const routeFundingClass = route?.fundingClass || 'OPEX';
  const isB17Mismatch = lines.length > 0 && lineExpenseType !== routeFundingClass;

  // Loading animation state
  if (screen === 'analysing') {
    return (
      <section
        className="grid min-h-[calc(100vh-56px)] w-full content-center gap-2 px-4 text-center items-center"
        role="status"
      >
        <div className="flex justify-center mb-10">
          <LoaderMorphingBlob variant="aurora" size="lg" />
        </div>
        <div className="flex justify-center">
          <TextShimmer
            className="text-3xl font-medium font"
            baseColor="#7474C1"
            shimmerColor="#4AB7B6"
            duration={4}
            spread={3}
          >
            Evaluating Route Advice
          </TextShimmer>
        </div>
        <p className="text-sm text-muted-foreground/60 mt-2">
          {catalog?.advisorName ?? 'The advisor'} is evaluating the 7 delivery routes against your brief.
        </p>
      </section>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 space-y-8" data-testid="advice-screen-container">
      {/* ============================================================ */}
      {/* 1. VERDICT HEADER WITH REQUISITION NUMBER (Spec 15.7) */}
      {/* ============================================================ */}
      <header
        data-testid="advice-verdict-header"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6"
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span
              data-testid="requisition-no-badge"
              className="px-2 py-0.5 rounded bg-muted border border-border font-mono font-bold text-foreground"
            >
              {draft?.requisitionNo || 'DRAFT'}
            </span>
            <span>·</span>
            <span>Route Evaluation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
            {advice?.headline ?? (screen === 'error' ? 'Could not evaluate advice' : 'Advice unavailable')}
          </h1>
        </div>

        {/* Single requested amount display (Spec 15.7) */}
        <div className="p-3.5 rounded-xl bg-card border border-border shadow-xs text-right sm:text-right shrink-0">
          <div className="text-xs text-muted-foreground font-medium">Requested allocation:</div>
          <div
            data-testid="requested-amount-display"
            className="text-lg font-mono font-bold text-primary"
          >
            {formatFilsToAed(requestedAmountMinor)}
          </div>
        </div>
      </header>

      {/* Error alert messages */}
      {message && (
        <section
          role="alert"
          data-testid="advice-error-banner"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs sm:text-sm text-destructive flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-destructive" />
            <span>{message}</span>
          </div>

          {/* If budget error (ROUTE_UNRESOLVED, BUDGET_NOT_AVAILABLE, BUDGET_PERIOD_MISSING), link to step 3 */}
          {(errorCode === 'ROUTE_UNRESOLVED' ||
            errorCode === 'BUDGET_NOT_AVAILABLE' ||
            errorCode === 'BUDGET_PERIOD_MISSING') && (
            <Button
              variant="outline"
              size="sm"
              data-testid="edit-budget-error-link"
              onClick={() => router.push(`${editUrl}?step=3`)}
              className="shrink-0 min-h-[36px] border-destructive/40 text-destructive hover:bg-destructive/10"
            >
              <Edit2 className="w-3.5 h-3.5 mr-1.5" />
              <span>Edit budget</span>
            </Button>
          )}
        </section>
      )}

      {/* Unavailable screen state */}
      {screen === 'unavailable' && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">Choose a route yourself</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Advice service is temporarily busy. You can choose a route directly or try again.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={remaining > 0 || pending}
              onClick={() => {
                setMessage('');
                setSelected('');
                setPreviews({});
                setScreen('analysing');
                setAttempt((v) => v + 1);
              }}
              className="min-h-[44px]"
            >
              {remaining ? `Try again in ${remaining}s` : 'Try again'}
            </Button>
          </div>

          <div className="grid gap-3">
            {routes.map((item) => (
              <div
                key={item.routeCode}
                className="p-4 rounded-xl border border-border bg-card space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Button
                    type="button"
                    variant={selected === item.routeCode ? 'default' : 'outline'}
                    aria-pressed={selected === item.routeCode}
                    disabled={pending}
                    onClick={() => {
                      if (selected !== item.routeCode) choose(item.routeCode);
                    }}
                    className="min-h-[44px] font-semibold"
                  >
                    {item.routeName}
                  </Button>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded bg-muted">
                    {item.fundingClass} / {item.spendType}
                  </span>
                </div>
                <FourFacts
                  startText={item.startText}
                  costModel={item.costModel}
                  commitmentText={item.commitmentText}
                  ownerTeamName={item.ownerTeamName}
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ============================================================ */}
      {/* 2. SELECTED ROUTE PANEL (Ring, Reasons, 4 Facts) (Spec 15.7) */}
      {/* ============================================================ */}
      {advice && route && (
        <section
          data-testid="selected-route-panel"
          className="rounded-2xl border border-primary/20 bg-card p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-4">
              {/* Fit Ring SVG */}
              <div className="relative grid size-18 place-items-center shrink-0" data-testid="fit-ring">
                {selectedFit !== null && (
                  <svg
                    className="absolute inset-0 size-full -rotate-90 text-primary"
                    viewBox="0 0 40 40"
                    aria-hidden="true"
                  >
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      className="text-muted/30"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength="100"
                      strokeDasharray={`${selectedFit} 100`}
                    />
                  </svg>
                )}
                <span className="text-center text-sm font-bold text-foreground">
                  {fitText(selectedFit)}
                </span>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {recommended ? 'Recommended Delivery Route' : 'Selected Delivery Route'}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  Why {route.routeName}
                </h2>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Classification: <strong className="text-foreground">{route.fundingClass}</strong> ({route.spendType})
                </div>
              </div>
            </div>

            <div className="text-xs bg-muted px-3 py-1.5 rounded-lg border border-border text-muted-foreground">
              {route.commitmentText || 'Standard commitment'}
            </div>
          </div>

          {/* Reasons List */}
          {reasons && reasons.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Key Reasons
              </div>
              <ul data-testid="advice-reasons" className="space-y-1.5 text-xs text-foreground">
                {reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Four Facts Component */}
          <FourFacts
            startText={route.startText}
            costModel={route.costModel}
            commitmentText={route.commitmentText}
            ownerTeamName={route.ownerTeamName}
          />
        </section>
      )}

      {/* ============================================================ */}
      {/* 3. ASKED-VERSUS-ADVISED COMPARISON TABLE (Spec 15.7) */}
      {/* ============================================================ */}
      {advice && (
        <section
          data-testid="asked-vs-advised-section"
          className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Route Comparison: Asked vs Advised
            </h2>
            <span className="text-xs text-muted-foreground">
              Requested route:{' '}
              <strong className="text-foreground">{asked ? asked.name : advice.recommended.name}</strong>
            </span>
          </div>

          <div className="overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-left text-xs" data-testid="asked-vs-advised-table">
              <thead className="bg-muted/50 border-b border-border text-[11px] uppercase font-semibold text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3">Attribute</th>
                  <th scope="col" className="p-3">
                    Your In-Mind Route ({asked ? asked.name : advice.recommended.name})
                  </th>
                  <th scope="col" className="p-3">
                    Advised Route ({advice.recommended.name})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {/* Row 1: Starts in */}
                <tr>
                  <td className="p-3 font-semibold text-muted-foreground">Starts in</td>
                  <td className="p-3 font-medium text-foreground">
                    {asked ? asked.startText : advice.recommended.startText}
                  </td>
                  <td className="p-3 font-medium text-foreground">
                    {advice.recommended.startText}
                  </td>
                </tr>

                {/* Row 2: Commitment */}
                <tr>
                  <td className="p-3 font-semibold text-muted-foreground">Commitment</td>
                  <td className="p-3 font-medium text-foreground">
                    {asked ? asked.commitmentText : advice.recommended.commitmentText}
                  </td>
                  <td className="p-3 font-medium text-foreground">
                    {advice.recommended.commitmentText}
                  </td>
                </tr>

                {/* Row 3: Your budget lines (B17 Warning or Match) */}
                <tr data-testid="budget-lines-row">
                  <td className="p-3 font-semibold text-muted-foreground">Your budget lines</td>
                  <td colSpan={2} className="p-3 space-y-2">
                    {lines.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-foreground font-mono">
                        {lines.map((bl) => (
                          <span key={bl.budgetLineId} className="px-2 py-0.5 rounded bg-muted border border-border">
                            {bl.code}
                          </span>
                        ))}
                      </div>
                    )}
                    {isB17Mismatch ? (
                      <div
                        data-testid="budget-lines-warning"
                        className="inline-flex items-center gap-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 font-medium"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                        <span>
                          Warning: Budget line type ({lineExpenseType}) differs from route ({routeFundingClass}).
                          Approvers will see this advisory note.
                        </span>
                      </div>
                    ) : (
                      <div
                        data-testid="budget-lines-match"
                        className="inline-flex items-center gap-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 text-emerald-900 dark:text-emerald-200 font-medium"
                      >
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>Budget lines match route funding class ({routeFundingClass}).</span>
                      </div>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 4. RANKING OF THE SEVEN ROUTES (Spec 15.7) */}
      {/* ============================================================ */}
      {advice && (
        <section
          data-testid="routes-ranking-section"
          className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
              How the Seven Routes Compare
            </h2>
            <span className="text-xs text-muted-foreground">Click a route to inspect or select</span>
          </div>

          <ol data-testid="routes-ranking-list" className="space-y-2">
            {[...advice.ranking]
              .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity))
              .map((item) => {
                const isSelected = selected === item.code;
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      data-testid={`ranking-route-card-${item.code}`}
                      aria-pressed={isSelected}
                      disabled={pending}
                      onClick={() => {
                        if (selected !== item.code) choose(item.code);
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left transition-all min-h-[44px] flex flex-col gap-2 ${
                        isSelected
                          ? 'border-primary bg-primary/10 ring-1 ring-primary shadow-xs'
                          : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-foreground flex items-center gap-2">
                          <span className="font-mono text-muted-foreground">{item.rank ?? '-'}.</span>
                          <span>{item.name}</span>
                          {item.code === advice.recommendedRoute && (
                            <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary font-bold text-[10px]">
                              Recommended
                            </span>
                          )}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {fitText(item.fitPct)}
                        </span>
                      </div>

                      {item.fitPct !== null && (
                        <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full rounded-full transition-all"
                            style={{ width: `${Math.max(0, Math.min(100, item.fitPct))}%` }}
                          />
                        </div>
                      )}

                      {item.reason && (
                        <p className="text-[11px] text-muted-foreground italic mt-0.5">
                          {item.reason}
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
          </ol>
        </section>
      )}

      {/* Note for approvers if non-recommended route selected */}
      {advice && !recommended && (
        <section className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-4">
          <label htmlFor="approver-note" className="block text-xs font-bold text-amber-900 dark:text-amber-200">
            Justification note for approvers (required when choosing a non-advised route):
          </label>
          <textarea
            id="approver-note"
            data-testid="approver-note-input"
            className="w-full min-h-[80px] rounded-lg border border-border bg-background p-3 text-xs focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Explain why you are choosing this route instead of the recommended route..."
            value={note}
            maxLength={500}
            disabled={pending}
            onChange={(e) => setNote(e.target.value)}
          />
        </section>
      )}

      {/* ============================================================ */}
      {/* 5. "WHO WILL APPROVE" ROW OF STAGES (Spec 15.7) */}
      {/* ============================================================ */}
      {route && (
        <section
          data-testid="who-will-approve-section"
          className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Who Will Approve
            </h2>
            <span className="text-xs text-muted-foreground">Approval chain for {route.routeName}</span>
          </div>

          {preview === undefined ? (
            <p className="text-xs text-muted-foreground animate-pulse" role="status">
              Checking approver stages…
            </p>
          ) : preview === null ? (
            <p className="text-xs text-destructive">
              Could not resolve approver chain. Select another route or return to Review.
            </p>
          ) : (
            <div data-testid="who-will-approve-stages" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {preview.steps.map((st, idx) => {
                const isBudgetOwnerStep = st.stepKey === 'BUDGET_OWNER';
                // Show line codes for budget owners per Spec 15.7
                const lineCodeDetails =
                  isBudgetOwnerStep && lines.length > 0
                    ? `(${lines.map((l) => l.code).join(', ')})`
                    : '';

                return (
                  <div
                    key={st.stepKey}
                    data-testid={`preview-step-${st.stepKey}`}
                    className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-muted-foreground font-semibold">
                      <span>Stage {idx + 1}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">
                        {st.stepKey}
                      </span>
                    </div>
                    <div className="font-bold text-foreground text-sm">{st.name}</div>
                    <div className="flex items-center gap-1.5 text-muted-foreground pt-1">
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {st.approver?.displayName
                          ? `${st.approver.displayName} ${lineCodeDetails}`.trim()
                          : isBudgetOwnerStep
                            ? `Budget Owners ${lineCodeDetails}`.trim()
                            : 'Assigned Approver'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {preview?.unresolvableStep && (
            <div
              data-testid="unresolvable-step-warning"
              className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-xs space-y-1"
            >
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Unresolvable Step: {preview.unresolvableStep.stepName}</span>
              </div>
              <p>{preview.unresolvableStep.reason}</p>
            </div>
          )}
        </section>
      )}

      {/* ============================================================ */}
      {/* 6. ACTION BAR (Spec 15.7) */}
      {/* ============================================================ */}
      <footer
        data-testid="advice-action-bar"
        className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6"
      >
        <Button
          type="button"
          variant="outline"
          data-testid="edit-request-button"
          disabled={pending}
          onClick={() => router.replace(editUrl)}
          className="min-h-[44px]"
        >
          <Edit2 className="w-4 h-4 mr-2" />
          <span>Edit request</span>
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          {asked && asked.code !== selected && (
            <Button
              type="button"
              variant="outline"
              data-testid="keep-asked-button"
              disabled={pending || !preview?.resolvable || !previews[asked.code]?.resolvable}
              onClick={() => void submit(asked.code)}
              className="min-h-[44px]"
            >
              {isSentBack ? `Resubmit with ${asked.name}` : `Keep ${asked.name} anyway`}
            </Button>
          )}

          {route && (
            <Button
              type="button"
              data-testid="go-with-route-button"
              disabled={pending || !preview?.resolvable}
              onClick={() => void submit(route.routeCode)}
              className="min-h-[44px] gap-2 font-semibold shadow-sm"
            >
              <span>{isSentBack ? `Resubmit with ${route.routeName}` : `Go with ${route.routeName}`}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
