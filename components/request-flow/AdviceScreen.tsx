'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Edit2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  getAdviceMix,
  previewRoute,
  readApiError,
  requestAdvice,
  resubmitRoute,
  saveAdviceMix,
  submitRoute,
  type ApiErrorDetails,
} from '@/lib/request-flow/api';
import type {
  AdviceMix,
  AdviceMixSaveInput,
  MixParamCode,
  MixPick,
  RequestCatalog,
  RequestPage,
  RouteAdvice,
  RoutePreview,
  RouteSubmission,
} from '@/lib/request-flow/types';
import { FlexisResultChoices } from './FlexisResultChoices';
import { AdviceLoadingDialog } from './AdviceLoadingDialog';
import styles from './ReviewAdvice.module.css';
import { personDisplayName, STEP_CAPTIONS } from '@/lib/request-flow/approval-steps';
import { Input } from '@/components/ui/input';
import { formatFilsToAed, parseAedToFils } from '@/lib/request-flow/budget-cost';

type RouteScreen = 'analysing' | 'advice' | 'unavailable' | 'error';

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
      className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 text-sm bg-muted/40 p-4 rounded-xl border border-border"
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

function adviceFailureMessage(failure: ApiErrorDetails) {
  if (failure.status === 429) return failure.message ?? 'Too many advice requests. Wait or choose a route yourself.';
  if (failure.status === 503) return failure.message ?? 'Advice is unavailable. Try again or choose a route yourself.';
  return failure.message ?? 'Could not get advice. Try again or choose a route yourself.';
}

export function AdviceScreen({ draft, catalog, initialAdvice, initialFailure, onAdvice, onEdit, onRefresh, onSelectAutomaticallyAgain, onRouteChange, onVendorError }: {
  draft: RequestPage;
  catalog: RequestCatalog;
  initialAdvice?: RouteAdvice | null;
  initialFailure?: ApiErrorDetails | null;
  onAdvice: (result: RouteAdvice) => void;
  onEdit: (step: number) => void;
  onRefresh: () => void;
  onRouteChange?: (route: string) => void;
  onVendorError?: (message: string) => void;
  onSelectAutomaticallyAgain?: () => Promise<void>;
}) {
  const router = useRouter();
  const id = draft.id;
  const isSentBack = draft.status === 'SENT_BACK';
  const effectiveAdvice = initialFailure ? null : initialAdvice ?? draft.advice;
  const [attempt, setAttempt] = useState(0);
  const [advice, setAdvice] = useState<RouteAdvice | undefined>(effectiveAdvice ?? undefined);
  const [screen, setScreen] = useState<RouteScreen>(effectiveAdvice ? 'advice' : initialFailure ? 'unavailable' : 'analysing');

  const [selected, setSelected] = useState(effectiveAdvice?.recommendedRoute ?? '');
  const [note, setNote] = useState('');
  const [deadline, setDeadline] = useState(() => initialFailure?.retryAfterSeconds ? Date.now() + initialFailure.retryAfterSeconds * 1000 : 0);
  const [remaining, setRemaining] = useState(initialFailure?.retryAfterSeconds ?? 0);
  const [previews, setPreviews] = useState<Record<string, RoutePreview | null>>({});
  const [message, setMessage] = useState(() => initialFailure ? adviceFailureMessage(initialFailure) : '');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [mix, setMix] = useState<AdviceMix | null>(null);
  const [mixPending, setMixPending] = useState(false);
  const [mixError, setMixError] = useState<{ message: string; stale: boolean } | null>(null);
  const [mixReadAttempt, setMixReadAttempt] = useState(0);
  const savingMix = useRef(false);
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
        } else {
          setRemaining(failure.retryAfterSeconds);
          setDeadline(failure.retryAfterSeconds ? Date.now() + failure.retryAfterSeconds * 1000 : 0);
          setMessage(adviceFailureMessage(failure));
          setScreen('unavailable');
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
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setDeadline(0);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const review = mix?.summary?.budgetEffect === 'REVIEW';
  const target = mix?.summary?.costAfterMinor ?? 0;
  const split = (review ? draft.budget?.lines ?? [] : []).map(line => {
    const value = amounts[line.budgetLineId] ?? (line.allocatedMinor / 100).toFixed(2);
    const amountMinor = parseAedToFils(value);
    const valid = /^\d+(?:\.\d{0,2})?$/.test(value) && amountMinor <= line.allocatedMinor;
    return { line, value, amountMinor, valid };
  });
  const assigned = split.reduce((sum, row) => sum + row.amountMinor, 0);
  const invalidSplit = review && (!split.length || assigned !== target || split.some(row => !row.valid));

  const finalRoute = mix?.summary?.finalRouteCode ?? selected;
  useEffect(() => { onRouteChange?.(finalRoute); }, [finalRoute, onRouteChange]);
  useEffect(() => {
    if (!selected || advice) return;
    const controller = new AbortController();
    void previewRoute(id, selected, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setPreviews((previous) => ({ ...previous, [selected]: result })); })
      .catch(() => { if (!controller.signal.aborted) setPreviews((previous) => ({ ...previous, [selected]: null })); });
    return () => controller.abort();
  }, [id, selected, advice]);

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
        setMixError({ message: details.message ?? 'Could not load FLEXIS choices. Try again.', stale: details.code === 'ADVICE_STALE' });
      });
    return () => controller.abort();
  }, [id, mixAdviceId, mixReadAttempt]);

  async function saveMix(input: AdviceMixSaveInput) {
    if (!mix || mixError || mix.stale || savingMix.current || submitting.current) return;
    savingMix.current = true;
    setMixPending(true);
    setRowErrors({});
    try {
      setMix(await saveAdviceMix(id, input));
    } catch (error) {
      const details = readApiError(error);
      setMixError({
        stale: details.code === 'ADVICE_STALE',
        message: details.code === 'ADVICE_STALE'
          ? 'Your answers changed. Get new advice.'
          : details.message ?? 'Could not confirm your choice. Reload the saved choices before continuing.',
      });
    } finally {
      savingMix.current = false;
      setMixPending(false);
    }
  }

  function retryMix() {
    setMix(null);
    setMixError(null);
    setMixReadAttempt((current) => current + 1);
  }

  function pickMix(param: MixParamCode, pick: MixPick, otherRouteCode?: string) {
    if (!advice) return;
    void saveMix({ adviceId: advice.adviceId, paramCode: param, pick, otherRouteCode });
  }

  function pickAllMix(pickAll: 'FLEXIS' | 'YOURS') {
    if (!advice || !mix) return;
    const route = mix.rows.find((row) => row.paramCode === 'ROUTE');
    if (pickAll === 'YOURS' && !route?.yours.value) {
      const rows = mix.rows.filter((row) => row.paramCode !== 'ROUTE' && !row.same && row.flexis)
        .map((row) => ({ param: row.paramCode, pick: 'YOURS' as const }));
      if (rows.length) void saveMix({ adviceId: advice.adviceId, rows });
      return;
    }
    void saveMix({ adviceId: advice.adviceId, pickAll });
  }

  async function submit(code: string) {
    if (invalidSplit || submitting.current || savingMix.current || !code || (advice ? !mix?.summary || mixError || mix.stale || mix.summary.gradeFits === false : !previews[code]?.resolvable)) return;
    submitting.current = true;
    setPending(true);
    setMessage('');
    setErrorCode(null);
    setRowErrors({});

    const decision: RouteSubmission['decision'] = (
      !advice
        ? 'NO_ADVICE'
        : code === advice.recommendedRoute
          ? 'FOLLOW_ADVICE'
          : code === advice.askedRoute
            ? 'KEEP_ASKED'
            : 'CHOOSE_OTHER'
    );

    const input: RouteSubmission = {
      ...(review && {
        revisedBudgetLines: split.filter(row => row.amountMinor > 0).map(({ line, amountMinor }) => ({
          budgetLineId: line.budgetLineId, amountMinor,
        })),
      }),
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
      const result = isSentBack
        ? await resubmitRoute(id, input, submitKey.current.key)
        : await submitRoute(id, input, submitKey.current.key);
      router.replace(`/app/requests/${result.id}`);
    } catch (error) {
      const details = readApiError(error);
      setErrorCode(details.code);
      const issues = details.details?.errors;
      if (Array.isArray(issues)) {
        const vendor = issues.find(item => item?.question === 'vendors' || item?.field === 'vendors');
        if (typeof vendor?.message === 'string' && onVendorError) {
          onVendorError(vendor.message);
          return;
        }
      }
      if (details.code === 'GRADE_NOT_IN_LEVEL') {
        setRowErrors({ LEVEL: details.message ?? 'Check the grade for this level.' });
      }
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
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  const routes = catalog?.routes ?? [];
  const disabledSet = new Set(
    [...(advice?.disabledRoutes ?? []), ...(catalog?.disabledRoutes ?? [])].map((r) =>
      r.toUpperCase(),
    ),
  );
  const isRouteDisabled = (code?: string | null) =>
    Boolean(code && disabledSet.has(code.toUpperCase()));
  const route = routes.find((item) => item.routeCode === finalRoute);
  const preview = previews[finalRoute];

  // B17 Check: Compare picked lines' expenseType with chosen route's fundingClass
  const lines = draft?.budget?.lines || [];
  const routeFundingClass = route?.fundingClass;
  const isB17Mismatch = lines.some((line) => line.expenseType !== routeFundingClass);

  if (screen === 'analysing') return <AdviceLoadingDialog onStopWaiting={() => {
    setMessage('You stopped waiting for FLEXIS advice. Try again or choose a route yourself.');
    setScreen('unavailable');
  }} />;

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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant={selected === item.routeCode ? 'default' : 'outline'}
                    aria-pressed={selected === item.routeCode}
                    disabled={pending}
                    onClick={() => {
                      setSelected(item.routeCode);
                    }}
                    className="min-h-11 min-w-0 whitespace-normal font-semibold [overflow-wrap:anywhere]"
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

      {advice && !advice.stale && (
        <FlexisResultChoices
          advice={advice} mix={mix} pending={pending || mixPending} error={mixError}
          rowErrors={rowErrors} note={note} onNote={setNote}
          onPick={pickMix} onPickAll={pickAllMix}
          onRefresh={onRefresh} onRetry={retryMix} isDisabled={isRouteDisabled}
        />
      )}

      {route && lines.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm">
          <p className="flex items-center gap-2 font-medium text-foreground" data-testid={isB17Mismatch ? 'budget-lines-warning' : 'budget-lines-match'}>
            {isB17Mismatch ? (
              <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            ) : (
              <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            )}
            <span>
              {isB17Mismatch
                ? `A budget line differs from the route funding class (${routeFundingClass}). Approvers will see this advisory note.`
                : `Budget lines match the route funding class (${routeFundingClass}).`}
            </span>
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Review readiness:</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <Check className="size-3" aria-hidden="true" />
              Ready for FLEXIS advice
            </span>
          </span>
        </div>
      )}

      {!advice && route && (
        <section
          data-testid="who-will-approve-section"
          className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4 shadow-xs print:break-inside-avoid"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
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
                          const approver = personDisplayName(st.approver?.displayName);
                          return (
                            <div
                              key={st.stepKey}
                              data-testid={`preview-step-${st.stepKey}`}
                              className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1 text-muted-foreground font-semibold">
                                <span className="font-bold text-foreground text-sm">{st.name}</span>
                                {isFinance && shortfallMinor > 0 && (
                                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                    {formatFilsToAed(shortfallMinor)}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{caption}</p>
                              {approver && <p className="break-words border-t border-border/40 pt-1 text-muted-foreground">{approver}</p>}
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


      {review && (
        <fieldset disabled={pending || mixPending} className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
          <legend className="px-1 font-semibold">Review budget allocations</legend>
          <p>Reduce the amounts to total {formatFilsToAed(target)}. Enter 0 to remove a line.</p>
          {split.map(({ line, value, valid }) => (
            <label key={line.budgetLineId} className="flex flex-wrap items-center justify-between gap-2">
              <span>{line.code} · {line.name} · Maximum {formatFilsToAed(line.allocatedMinor)}</span>
              <Input aria-label={line.code + ' (AED)'} inputMode="decimal" value={value}
                aria-invalid={!valid} className="min-h-11 w-40 rounded-md border bg-background px-3 text-right tabular-nums aria-invalid:border-destructive"
                onChange={event => setAmounts({ ...amounts, [line.budgetLineId]: event.target.value })} />
            </label>
          ))}
          <p aria-live="polite" className={invalidSplit ? 'text-destructive' : 'text-muted-foreground'}>
            {split.some(row => !row.valid)
              ? 'Enter an amount between zero and the line maximum with up to two decimal places.'
              : assigned === target ? 'Allocation matches the new total.'
              : (assigned > target ? 'Reduce by ' : 'Still to allocate ') + formatFilsToAed(Math.abs(assigned - target))}
          </p>
        </fieldset>
      )}

      <footer data-testid="advice-action-bar" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-xs print:break-inside-avoid">
        <div className="min-w-0 text-sm">
          {route ? (
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground [overflow-wrap:anywhere]">
                Ready to submit via <span>{route.routeName}</span>
                {mix?.summary?.costAfterMinor != null ? (
                  <span className="tabular-nums"> · {formatFilsToAed(mix.summary.costAfterMinor)}</span>
                ) : null}
              </p>
              {mix?.summary?.approvers?.length ? (
                <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                  {mix.summary.approvers.length}-stage sequential approval ·{' '}
                  {mix.summary.approvers.map((s) => s.stepName).join(' → ')}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-muted-foreground">Review your choices before submitting.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button type="button" variant="outline" className="min-h-11 rounded-xl" disabled={pending || mixPending} onClick={() => onEdit(1)}>Edit request</Button>
          <Button type="button" className={`min-h-11 rounded-xl ${styles.action}`} disabled={invalidSplit || pending || mixPending || (advice ? !mix?.summary || Boolean(mixError) || mix.stale || mix.summary.gradeFits === false : !preview?.resolvable)}
            onClick={() => void submit(finalRoute)}>
            {pending ? 'Submitting…' : isSentBack ? 'Resubmit request' : 'Submit request'}
          </Button>
        </div>
      </footer>
    </div>
  );
}
