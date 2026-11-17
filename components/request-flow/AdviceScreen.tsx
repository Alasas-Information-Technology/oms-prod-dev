'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  getCatalog,
  getRequestPage,
  previewRoute,
  readApiError,
  requestAdvice,
  submitRoute,
  resubmitRoute,
} from '@/lib/request-flow/api';
import type {
  ContractRoute,
  RequestCatalog,
  RouteAdvice,
  RoutePreview,
  RouteSubmission,
} from '@/lib/request-flow/types';
import type { RouteScreen } from './types';
import { TextShimmer } from '../loading-ui/text-shimmer';
import LoaderMorphingBlob from '../ui/loader-morphing-blob';
import { ProcessingTrace } from '../processing-trace';

const button = 'min-h-11 rounded-lg border border-border px-4 py-2 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const primary = `${button} bg-primary text-primary-foreground`;

function fitText(fit: number | null) {
  return fit === null ? 'Not scored' : `${fit}%`;
}

function Facts({ route }: { route: ContractRoute }) {
  const entries: Array<[string, string | null]> = [
    ['Time to start', route.startText],
    ['Cost model', route.costModel],
    ['Commitment', route.commitmentText],
    ['Handled by', route.ownerTeamName],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
      {entries.map(([label, value]) => (
        <div key={label} className="min-w-0 break-words">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AdviceScreen({ id, expectedVersion }: { id: string; expectedVersion: number }) {
  const router = useRouter();
  const review = `/app/requests/${id}/edit`;
  const [attempt, setAttempt] = useState(0);
  const [catalog, setCatalog] = useState<RequestCatalog>();
  const [advice, setAdvice] = useState<RouteAdvice>();
  const [screen, setScreen] = useState<RouteScreen>('analysing');
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition

  const [selected, setSelected] = useState('');
  const [isSentBack, setIsSentBack] = useState(false);
  const [note, setNote] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [previews, setPreviews] = useState<Record<string, RoutePreview | null>>({});
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const submitKey = useRef<{ body: string; key: string } | null>(null);
  const asked = advice?.askedRoute !== advice?.recommendedRoute ? advice?.asked : null;

  useEffect(() => {
    const controller = new AbortController();
    const started = performance.now();
    async function analyse() {
      try {
        const [draft, routeCatalog] = await Promise.all([getRequestPage(id), getCatalog()]);
        if (controller.signal.aborted) return;
        if (draft.status !== 'DRAFT' && draft.status !== 'SENT_BACK') {
          router.replace(`${review}?adviceChanged=1`);
          return;
        }
        if (draft.status === 'SENT_BACK') {
          setIsSentBack(true);
        }
        setCatalog(routeCatalog);
        let result: RouteAdvice | undefined;
        let failure = readApiError(null);
        try {
          result = await requestAdvice(id, controller.signal);
        } catch (error) {
          failure = readApiError(error);
        }
        await new Promise(resolve => setTimeout(resolve, Math.max(0, 2500 - (performance.now() - started))));
        if (controller.signal.aborted) return;
        if (result?.stale) {
          if (!controller.signal.aborted) router.replace(`${review}?adviceChanged=1`);
          return;
        }
        if (controller.signal.aborted) return;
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
        setMessage(readApiError(error).message ?? 'Could not load the request. Return to Review and try again.');
        setScreen('error');
      }
    }
    void analyse();
    return () => controller.abort();
  }, [attempt, expectedVersion, id, review, router]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [deadline]);

  const askedCode = asked?.code;
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    const codes = new Set([selected, ...(askedCode ? [askedCode] : [])]);
    for (const code of codes) {
      void previewRoute(id, code, controller.signal)
        .then(result => {
          if (!controller.signal.aborted) setPreviews(current => ({ ...current, [code]: result }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setPreviews(current => ({ ...current, [code]: null }));
        });
    }
    return () => controller.abort();
  }, [askedCode, id, selected]);

  async function submit(code: string) {
    if (submitting.current || !previews[code]?.resolvable) return;
    submitting.current = true;
    setPending(true);
    setMessage('');
    const decision: RouteSubmission['decision'] = !advice ? 'NO_ADVICE'
      : code === advice.recommendedRoute ? 'FOLLOW_ADVICE'
        : code === advice.askedRoute ? 'KEEP_ASKED' : 'CHOOSE_OTHER';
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
      if (details.code === 'ADVICE_STALE' || details.code === 'DRAFT_VERSION_CONFLICT') {
        router.replace(`${review}?adviceChanged=1`);
        return;
      }
      if (details.code === 'ROUTE_UNRESOLVED') {
        const stepName = typeof details.details?.stepName === 'string' ? details.details.stepName : null;
        const unitName = typeof details.details?.orgUnitName === 'string' ? details.details.orgUnitName : null;
        const where = unitName ? `${stepName ?? 'This step'} for ${unitName}` : stepName;
        setMessage(
          [details.message ?? 'This route cannot be resolved yet.', where ? `Step: ${where}.` : null]
            .filter(Boolean)
            .join(' '),
        );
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
  const route = routes.find(item => item.routeCode === selected);
  const ranked = advice?.ranking.find(item => item.code === selected);
  const recommended = selected === advice?.recommendedRoute;
  const preview = previews[selected];
  const selectedFit = (recommended ? advice?.recommended.fitPct : ranked?.fitPct) ?? null;
  const reasons = recommended ? advice?.recommended.reasons : ranked?.reason ? [ranked.reason] : [];

  if (screen === 'analysing') {
    return (
      <section className="grid min-h-[calc(100vh-56px)] w-full content-center gap-2 px-4 text-center items-center" role="status">

        <div className="flex justify-center mb-10">
          <LoaderMorphingBlob variant="aurora" size="lg" />
        </div>
        <div className="flex justify-center">
          <TextShimmer className="text-3xl font-medium font" baseColor='#7474C1' shimmerColor='#4AB7B6' duration={4} spread={3} >
            Reading Your Need
          </TextShimmer>
        </div>
        <p className="text-sm text-muted-foreground/50">
          {catalog?.advisorName ?? 'The advisor'} is comparing your answers with the seven routes.
        </p>

      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-semibold">
        {advice?.headline ?? (screen === 'error' ? 'Could not get advice' : 'Advice unavailable')}
      </h1>
      {message && <p role="status" className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{message}</p>}
      {screen === 'unavailable' && (
        <>
          <button
            type="button"
            className={button}
            disabled={remaining > 0 || pending}
            onClick={() => {
              setMessage('');
              setSelected('');
              setPreviews({});
              setScreen('analysing');
              setAttempt(value => value + 1);
            }}
          >
            {remaining ? `Try again in ${remaining}s` : 'Try again'}
          </button>
          <h2 className="text-xl font-semibold">Choose a route yourself</h2>
          <ul className="grid gap-3">
            {routes.map(item => (
              <li className="space-y-2 rounded-lg border border-border p-4" key={item.routeCode}>
                <button
                  type="button"
                  className={button}
                  aria-pressed={selected === item.routeCode}
                  disabled={pending}
                  onClick={() => {
                    if (selected !== item.routeCode) choose(item.routeCode);
                  }}
                >
                  {item.routeName}
                </button>
                <Facts route={item} />
              </li>
            ))}
          </ul>
        </>
      )}
      {advice && asked && (
        <div className="grid grid-cols-2 gap-3">
          {[asked, advice.recommended].map(item => (
            <section key={item.code} className="min-w-0 space-y-2 break-words rounded-lg border border-border p-4">
              <h2 className="font-semibold">
                {item.name} · {fitText(item.fitPct)}
              </h2>
              <dl className="text-sm">
                <dt>Starts in</dt>
                <dd>{item.startText}</dd>
                <dt>Commitment</dt>
                <dd>{item.commitmentText}</dd>
                <dt>Budget</dt>
                <dd>{item.costModel}</dd>
              </dl>
            </section>
          ))}
        </div>
      )}
      {advice && route && (
        <section className="space-y-4 rounded-lg border border-border p-4">
          <h2 className="text-xl font-semibold">Why {route.routeName}</h2>
          <div className="relative grid size-20 place-items-center">
            {selectedFit !== null && (
              <svg className="absolute inset-0 size-full -rotate-90 text-primary" viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="3" pathLength="100" strokeDasharray={`${selectedFit} 100`} />
              </svg>
            )}
            <span className="text-center text-sm font-semibold">{fitText(selectedFit)}</span>
          </div>
          <p>
            {route.fundingClass} / {route.spendType}
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {reasons?.map(reason => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <Facts route={route} />
        </section>
      )}
      {advice && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">How the seven routes compare</h2>
          <ol className="space-y-2">
            {[...advice.ranking]
              .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity))
              .map(item => (
                <li key={item.code}>
                  <button
                    type="button"
                    className={`${button} grid w-full gap-1 text-left aria-pressed:bg-muted`}
                    aria-pressed={selected === item.code}
                    disabled={pending}
                    onClick={() => {
                      if (selected !== item.code) choose(item.code);
                    }}
                  >
                    <span className="flex justify-between gap-2">
                      <span>{item.name}</span>
                      <span>{fitText(item.fitPct)}</span>
                    </span>
                    {item.fitPct !== null && (
                      <progress className="h-2 w-full accent-primary" aria-label={`${item.name} fit`} value={item.fitPct} max={100} />
                    )}
                  </button>
                </li>
              ))}
          </ol>
        </section>
      )}
      {advice && !recommended && (
        <label className="grid gap-2">
          Add a note for the approvers
          <textarea
            className="min-h-24 rounded-lg border border-border bg-background p-3 focus-visible:ring-2 focus-visible:ring-ring"
            value={note}
            maxLength={500}
            disabled={pending}
            onChange={event => setNote(event.target.value)}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        {route && (
          <button type="button" className={primary} disabled={pending || !preview?.resolvable} onClick={() => void submit(route.routeCode)}>
            {isSentBack ? `Resubmit with ${route.routeName}` : `Go with ${route.routeName}`}
          </button>
        )}
        {asked && (
          <button
            type="button"
            className={button}
            disabled={pending || !preview?.resolvable || !previews[asked.code]?.resolvable}
            onClick={() => void submit(asked.code)}
          >
            {isSentBack ? `Resubmit with ${asked.name}` : `Keep ${asked.name} anyway`}
          </button>
        )}
        <button type="button" className={button} disabled={pending} onClick={() => router.replace(review)}>
          Edit request
        </button>
      </div>
      {route && (
        <section aria-live="polite" className="space-y-1 text-sm text-muted-foreground">
          <h2 className="font-semibold">Who will approve</h2>
          {preview === undefined ? (
            <p>Checking approvers…</p>
          ) : preview === null ? (
            <p>Could not check approvers. Select another route or return to Review.</p>
          ) : (
            <>
              <ol className="list-decimal pl-5">
                {preview.steps.map(step => (
                  <li key={step.stepKey}>
                    {step.name}
                    {step.approver?.displayName && ` · ${step.approver.displayName}`}
                  </li>
                ))}
              </ol>
              {preview.unresolvableStep && (
                <p>
                  {preview.unresolvableStep.stepName}
                  {preview.unresolvableStep.orgUnitName ? ` · ${preview.unresolvableStep.orgUnitName}` : ''}
                  {` · ${preview.unresolvableStep.reason}`}
                </p>
              )}
            </>
          )}
          {asked && asked.code !== selected && previews[asked.code]?.unresolvableStep && (
            <p>
              {asked.name} · {previews[asked.code]?.unresolvableStep?.reason}
            </p>
          )}
        </section>
      )}
    </section>
  );
}
