'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Edit2,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  getAdviceMix,
  previewRoute,
  readApiError,
  validateDraft,
  requestAdvice,
  resubmitRoute,
  saveAdviceMix,
  submitRoute,
} from '@/lib/request-flow/api';
import type {
  AdviceAsked,
  AdviceDecision,
  AdviceMix,
  MixParamCode,
  MixPick,
  RequestCatalog,
  RequestPage,
  RouteAdvice,
  RoutePreview,
  RouteSubmission,
} from '@/lib/request-flow/types';
import { BuildYourRequest } from './BuildYourRequest';
import type { RouteScreen } from './types';
import { AdviceLoadingDialog } from './AdviceLoadingDialog';
import styles from './ReviewAdvice.module.css';
import { STEP_CAPTIONS } from '@/lib/request-flow/approval-steps';
import { formatFilsToAed } from '@/lib/request-flow/budget-cost';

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
      className="grid grid-cols-2 gap-3 text-sm bg-muted/40 p-4 rounded-xl border border-border"
    >
      {entries.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground font-medium">{label}</dt>
          <dd className="font-semibold text-foreground mt-0.5 break-words">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdviceScreen({ draft, catalog, initialAdvice, onAdvice, onEdit, onRefresh, onSelectAutomaticallyAgain, scoringPanel, scoringPending }: {
  draft: RequestPage;
  scoringPanel?: ReactNode;
  scoringPending?: boolean;
  catalog: RequestCatalog;
  initialAdvice?: RouteAdvice | null;
  onAdvice: (result: RouteAdvice) => void;
  onEdit: (step: number) => void;
  onRefresh: () => void;
  onSelectAutomaticallyAgain?: () => Promise<void>;
}) {
  const router = useRouter();
  const id = draft.id;
  const isSentBack = draft.status === 'SENT_BACK';
  const effectiveAdvice = initialAdvice ?? draft.advice;
  const [adoptedRoute, setAdoptedRoute] = useState<string | null>(null);
  const [adoptedDecision, setAdoptedDecision] = useState<AdviceDecision | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [advice, setAdvice] = useState<RouteAdvice | undefined>(effectiveAdvice ?? undefined);
  const [screen, setScreen] = useState<RouteScreen>(effectiveAdvice ? 'advice' : 'analysing');

  const [selected, setSelected] = useState(effectiveAdvice?.recommendedRoute ?? '');
  const [note, setNote] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [previews, setPreviews] = useState<Record<string, RoutePreview | null>>({});
  const [message, setMessage] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [mix, setMix] = useState<AdviceMix | null>(null);
  const [mixPending, setMixPending] = useState(false);
  const [mixError, setMixError] = useState('');
  const [rowErrors, setRowErrors] = useState<Partial<Record<MixParamCode, string>>>({});
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const submitKey = useRef<{ body: string; key: string } | null>(null);

  useEffect(() => {
    if ((attempt === 0 && effectiveAdvice) || screen !== 'analysing') {
      return;
    }
    const controller = new AbortController();

    async function analyse() {
      try {
        let result: RouteAdvice | undefined;
        let failure = readApiError(null);
        try {
          result = await requestAdvice(id, controller.signal);
        } catch (error) {
          failure = readApiError(error);
        }

        if (controller.signal.aborted) return;

        if (result?.stale) {
          onRefresh();
          return;
        }

        if (result) {
          setAdvice(result);
          onAdvice(result);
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

        setMessage(readApiError(error).message ?? 'Could not load request. Return to Review and try again.');
        setScreen('error');
      }
    }

    void analyse();
    return () => controller.abort();
  }, [attempt, id, effectiveAdvice, screen, onAdvice, onRefresh]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  // Load preview for selected route
  const recommendedCode = advice?.recommendedRoute;
  const askedCode = advice?.askedRoute ?? draft?.preferredRouteCode ?? null;
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const codes = new Set([selected, ...(askedCode ? [askedCode] : []), ...(recommendedCode ? [recommendedCode] : [])]);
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
  }, [askedCode, recommendedCode, id, selected]);

  // Revision 6 X4: the mix is saved on the server and read back; the screen
  // never treats its own state as the source of truth.
  const mixAdviceId = advice?.adviceId ?? null;
  useEffect(() => {
    if (!mixAdviceId) return;
    const controller = new AbortController();
    void getAdviceMix(id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setMix(result);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const details = readApiError(error);
        if (details.code === 'ADVICE_STALE') {
          setMixError('Your answers changed. Get new advice.');
        }
      });
    return () => controller.abort();
  }, [id, mixAdviceId]);

  async function pickMix(param: MixParamCode, pick: MixPick, otherRouteCode?: string | null) {
    if (!advice || mixPending) return;
    setMixPending(true);
    setMixError('');
    setRowErrors({});
    try {
      const saved = await saveAdviceMix(id, {
        adviceId: advice.adviceId,
        rows: [{ param, pick, otherRouteCode: otherRouteCode ?? null }],
      });
      setMix(saved);
    } catch (error) {
      const details = readApiError(error);
      if (details.code === 'ADVICE_STALE') {
        setMixError('Your answers changed. Get new advice.');
        return;
      }
      setMixError(details.message ?? 'Could not save your choice. Try again.');
    } finally {
      setMixPending(false);
    }
  }

  async function pickAllMix(pickAll: 'FLEXIS' | 'YOURS') {
    if (!advice || mixPending) return;
    setMixPending(true);
    setMixError('');
    setRowErrors({});
    try {
      const saved = await saveAdviceMix(id, { adviceId: advice.adviceId, pickAll });
      setMix(saved);
    } catch (error) {
      const details = readApiError(error);
      if (details.code === 'ADVICE_STALE') {
        setMixError('Your answers changed. Get new advice.');
        return;
      }
      setMixError(details.message ?? 'Could not save your choice. Try again.');
    } finally {
      setMixPending(false);
    }
  }

  async function submit(code: string) {
    if (submitting.current || scoringPending || !previews[code]?.resolvable) return;
    submitting.current = true;
    setPending(true);
    setMessage('');
    setErrorCode(null);
    setRowErrors({});

    const decision: RouteSubmission['decision'] = adoptedDecision ?? (
      !advice
        ? 'NO_ADVICE'
        : code === advice.recommendedRoute
          ? 'FOLLOW_ADVICE'
          : code === advice.askedRoute
            ? 'KEEP_ASKED'
            : 'CHOOSE_OTHER'
    );

    const input: RouteSubmission = {
      expectedVersion: draft.version,
      adviceId: advice?.adviceId ?? null,
      routeCode: code,
      decision,
      reason: decision === 'KEEP_ASKED' || decision === 'CHOOSE_OTHER' ? note.trim() || null : null,
      note: note.trim() || null,
    };

    const body = JSON.stringify(input);
    if (submitKey.current?.body !== body) submitKey.current = { body, key: crypto.randomUUID() };

    try {
      const validation = await validateDraft(id);
      if (!validation.ok) {
        setMessage(validation.items.map((item) => item.message).join(' '));
        return;
      }
      const result = isSentBack
        ? await resubmitRoute(id, input, submitKey.current.key)
        : await submitRoute(id, input, submitKey.current.key);
      router.replace(`/app/requests/${result.id}`);
    } catch (error) {
      const details = readApiError(error);
      setErrorCode(details.code);
      if (details.code === 'MIX_FINAL_INVALID') {
        const detailCode = typeof details.details?.code === 'string' ? details.details.code : null;
        const row: MixParamCode | null =
          detailCode === 'ROUTE_DISABLED'
            ? 'ROUTE'
            : detailCode === 'DURATION_NOT_A_STOP'
              ? 'DURATION'
              : detailCode === 'PEOPLE_OUT_OF_RANGE'
                ? 'PEOPLE'
                : null;
        if (row) {
          setRowErrors({ [row]: details.message ?? 'This value cannot be submitted.' });
        }
      }
      if (details.code === 'ADVICE_STALE' || details.code === 'DRAFT_VERSION_CONFLICT' || details.code === 'REVISION_VERSION_CONFLICT') {
        onRefresh();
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
    setAdoptedRoute(null);
    setAdoptedDecision(null);
    setSelected(code);
  }

  function adopt(code: string, decision: AdviceDecision = 'FOLLOW_ADVICE') {
    if (code !== selected) choose(code);
    setAdoptedRoute(code);
    setAdoptedDecision(decision);
  }

  const routes = catalog?.routes ?? [];
  const disabledSet = new Set(
    [...(advice?.disabledRoutes ?? []), ...(catalog?.disabledRoutes ?? [])].map((r) =>
      r.toUpperCase(),
    ),
  );
  const isRouteDisabled = (code?: string | null) =>
    Boolean(code && disabledSet.has(code.toUpperCase()));
  const route = routes.find((r) => r.routeCode === selected);
  const recommended = selected === advice?.recommendedRoute;
  const askedRouteObj = askedCode ? routes.find((r) => r.routeCode === askedCode) : null;
  const asked: AdviceAsked | null = advice?.asked ?? (askedRouteObj
    ? {
      code: askedRouteObj.routeCode,
      name: askedRouteObj.routeName,
      fitPct: null,
      startText: askedRouteObj.startText ?? null,
      commitmentText: askedRouteObj.commitmentText ?? null,
      costModel: askedRouteObj.costModel ?? null,
    }
    : null);
  const isSameRoute = Boolean(asked && advice && asked.code === advice.recommendedRoute);
  const preview = previews[selected];


  // B17 Check: Compare picked lines' expenseType with chosen route's fundingClass
  const lines = draft?.budget?.lines || [];
  const routeFundingClass = route?.fundingClass;
  const isB17Mismatch = lines.some((line) => line.expenseType !== routeFundingClass);

  if (screen === 'analysing') return <AdviceLoadingDialog />;

  return (
    <div className={"w-full min-w-0 space-y-4"} data-testid="advice-screen-container">
      {/* Error alert messages */}
      {message && (
        <section
          role="alert"
          data-testid="advice-error-banner"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs sm:text-sm text-destructive flex flex-col justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-destructive" />
            <span>{message}</span>
          </div>

          {/* If budget error (ROUTE_UNRESOLVED, BUDGET_NOT_AVAILABLE, BUDGET_PERIOD_MISSING), link to step 3 */}
          {(errorCode === 'ROUTE_UNRESOLVED' ||
            errorCode === 'BUDGET_NOT_AVAILABLE' ||
            errorCode === 'BUDGET_PERIOD_MISSING') && (
              <div className="flex flex-wrap items-center gap-2">
                {errorCode === 'BUDGET_NOT_AVAILABLE' && onSelectAutomaticallyAgain && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid="advice-select-auto-again"
                    onClick={() => void onSelectAutomaticallyAgain().then(() => onEdit(3))}
                    className="shrink-0 min-h-11 border-destructive/40 text-destructive hover:bg-destructive/10"
                  >
                    Select automatically again
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="edit-budget-error-link"
                  onClick={() => onEdit(3)}
                  className="shrink-0 min-h-11 border-destructive/40 text-destructive hover:bg-destructive/10"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                  <span>Edit budget</span>
                </Button>
              </div>
            )}
        </section>
      )}

      {/* Unavailable screen state */}
      {(screen === 'unavailable' || screen === 'error') && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">Choose a route yourself</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Select a delivery route to preview its approval stages.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={remaining > 0 || pending}
              onClick={() => {
                setMessage('');
                setAdoptedRoute(null);
                setErrorCode(null);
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

      {scoringPanel && <div className="min-w-0 space-y-3">{scoringPanel}</div>}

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
          onClick={() => onEdit(1)}
          className="min-h-[44px]"
        >
          <Edit2 className="w-4 h-4 mr-2" />
          <span>Edit request</span>
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          {asked && !isRouteDisabled(asked.code) && (
            <Button
              type="button"
              variant="outline"
              data-testid="keep-asked-button"
              disabled={pending || Boolean(previews[asked.code] && !previews[asked.code]?.resolvable)}
              aria-pressed={adoptedDecision === 'KEEP_ASKED'}
              onClick={() => adopt(asked.code, 'KEEP_ASKED')}
              className={`${styles.decision} min-h-11 max-w-full whitespace-normal`}
            >
              {isSameRoute ? `Keep selected (${asked.name})` : `Keep ${asked.name}`}
              <Check className={styles.decisionCheck} aria-hidden="true" />
            </Button>
          )}

          {advice && (
            <Button
              type="button"
              data-testid="go-with-route-button"
              disabled={pending || !previews[advice.recommendedRoute]?.resolvable}
              aria-pressed={adoptedDecision === 'FOLLOW_ADVICE'}
              onClick={() => adopt(advice.recommendedRoute, 'FOLLOW_ADVICE')}
              className={`${styles.decision} min-h-11 max-w-full whitespace-normal gap-2 font-semibold text-foreground dark:text-primary-foreground`}
            >
              Proceed with recommendation{adoptedDecision === 'FOLLOW_ADVICE' ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
            </Button>
          )}
          {route && !recommended && selected !== asked?.code && (
            <Button
              type="button"
              disabled={pending || !preview?.resolvable}
              aria-pressed={adoptedDecision === 'CHOOSE_OTHER'}
              onClick={() => adopt(selected, 'CHOOSE_OTHER')}
              className={`${styles.decision} min-h-11 max-w-full whitespace-normal text-foreground dark:text-primary-foreground`}
            >
              Use {route.routeName}<Check className={styles.decisionCheck} aria-hidden="true" />
            </Button>
          )}
          {adoptedRoute === selected && preview?.resolvable && (
            <Button
              type="button"
              disabled={pending || scoringPending}
              onClick={() => void submit(selected)}
              className="min-h-11 text-foreground dark:text-primary-foreground"
            >
              {isSentBack ? 'Resubmit requisition' : 'Submit requisition'}
            </Button>
          )}
        </div>
      </footer>
      <p role="status" className="text-sm font-semibold">
        {adoptedRoute &&
          (isSameRoute
            ? adoptedDecision === 'KEEP_ASKED'
              ? `${route?.routeName ?? adoptedRoute} (keeping your parameters) selected for submission.`
              : `${route?.routeName ?? adoptedRoute} (with FLEXIS recommendation) selected for submission.`
            : `${route?.routeName ?? adoptedRoute} selected for submission.`)}
      </p>

      {advice && (
        <details className="rounded-xl border border-border bg-card p-4">
          <summary className={`${styles.disclosure} font-semibold`}>
            Compare all routes<ChevronDown aria-hidden="true" />
          </summary>
          <ol data-testid="routes-ranking-list" className="mt-3 space-y-2">
            {[...advice.ranking]
              .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity))
              .map((item) => {
                const isSelected = selected === item.code;
                const itemDisabled = Boolean(item.disabled) || isRouteDisabled(item.code);
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      data-testid={`ranking-route-card-${item.code}`}
                      aria-pressed={isSelected}
                      aria-disabled={itemDisabled || undefined}
                      disabled={pending || itemDisabled}
                      onClick={() => {
                        if (!itemDisabled && selected !== item.code) choose(item.code);
                      }}
                      className={`${styles.routeChoice} w-full p-4 rounded-xl border text-left min-h-[44px] flex flex-col gap-2 ${
                        itemDisabled
                          ? 'border-border/60 bg-muted/40 opacity-60 cursor-not-allowed'
                          : isSelected
                            ? 'border-foreground bg-secondary-tint'
                            : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="tabular-nums text-muted-foreground">{item.rank ?? '-'}.</span>
                          <span>{item.name}</span>
                          {itemDisabled ? (
                            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium text-[10px]">
                              Not available here
                            </span>
                          ) : item.code === advice.recommendedRoute && (
                            <span className="px-2 py-0.5 rounded-full bg-primary/20 text-foreground font-bold text-[10px]">
                              Recommended
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums font-bold text-foreground">
                          {fitText(item.fitPct)}
                        </span>
                      </div>

                      {item.fitPct !== null && (
                        <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full rounded-full"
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
        </details>
      )}
      {advice && !advice.stale && (
        <BuildYourRequest
          mix={mix}
          routes={routes.map((item) => ({
            code: item.routeCode,
            name: item.routeName,
            disabled: isRouteDisabled(item.routeCode),
          }))}
          pending={pending || mixPending}
          error={mixError}
          note={note}
          rowErrors={rowErrors}
          onNoteChange={setNote}
          onPick={(param, pick, otherRouteCode) => void pickMix(param, pick, otherRouteCode)}
          onPickAll={(pickAll) => void pickAllMix(pickAll)}
          onGetNewAdvice={() => {
            setMixError('');
            setPreviews({});
            setScreen('analysing');
            setAttempt((value) => value + 1);
          }}
        />
      )}

      {route && lines.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm" data-testid={isB17Mismatch ? 'budget-lines-warning' : 'budget-lines-match'}>
          {isB17Mismatch ? <AlertTriangle aria-hidden="true" /> : <Check aria-hidden="true" />}
          {isB17Mismatch ? `A budget line differs from the route funding class (${routeFundingClass}). Approvers will see this advisory note.` : `Budget lines match the route funding class (${routeFundingClass}).`}
        </p>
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
            <div data-testid="who-will-approve-stages" className="space-y-3">
              {(() => {
                const stageMap = new Map<number, typeof preview.steps>();
                for (const st of preview.steps) {
                  const list = stageMap.get(st.stage) || [];
                  list.push(st);
                  stageMap.set(st.stage, list);
                }
                const sortedStages = Array.from(stageMap.keys()).sort((a, b) => a - b);
                const shortfallMinor = draft?.budget?.shortfallMinor ?? Math.max(
                  0,
                  (draft?.budget?.cost?.requestedAmountMinor ?? 0) -
                  (draft?.budget?.lines?.reduce((s, l) => s + (l.allocatedMinor || 0), 0) ?? 0),
                );

                return sortedStages.map((stageNum) => {
                  const stageSteps = stageMap.get(stageNum) || [];
                  return (
                    <div key={`stage-${stageNum}`} className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Stage {stageNum}
                      </div>
                      <div className={stageSteps.length > 1 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
                        {stageSteps.map((st) => {
                          const caption = STEP_CAPTIONS[st.stepKey] || st.name;
                          const isFinance = st.stepKey === 'FINANCE';
                          return (
                            <div
                              key={st.stepKey}
                              data-testid={`preview-step-${st.stepKey}`}
                              className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between text-muted-foreground font-semibold">
                                <span className="font-bold text-foreground text-sm">{st.name}</span>
                                {isFinance && shortfallMinor > 0 && (
                                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                    {formatFilsToAed(shortfallMinor)}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{caption}</p>
                              <div className="flex items-center gap-1.5 text-muted-foreground pt-1 border-t border-border/40">
                                <User className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                  {st.approver?.displayName || 'Assigned Approver'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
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


    </div>
  );
}
