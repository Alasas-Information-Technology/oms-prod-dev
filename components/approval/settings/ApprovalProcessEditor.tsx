"use client";

import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import Link from "next/link";
import { List, MoreHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApprovalCatalog, getApprovalProcess, getApprovalVersion } from "@/lib/approval-config/api";
import { previewDefinitionKey, readRoutePreview, writeRoutePreview, type StoredRoutePreview } from "@/lib/approval-config/preview-session";
import type { ApprovalStep, StepTexts } from "@/lib/approval-config/types";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { ApprovalRouteCanvas } from "./ApprovalRouteCanvas";
import { RouteRail } from "./RouteRail";
import { ApprovalBindings } from "./ApprovalBindings";
import { ApprovalHistory } from "./ApprovalHistory";
import { ApprovalRules } from "./ApprovalRules";
import { ReviewApprovalDraft } from "./ReviewApprovalDraft";
import { RouteTestPanel } from "./RouteTestPanel";
import { DraftStepPanel } from "./DraftStepPanel";
import { useApprovalDraft } from "./useApprovalDraft";
import { newStep, orderSteps } from "./draft-route";

const tabs = [
  { id: "route", label: "Route" },
  { id: "used-for", label: "Used for" },
  { id: "rules", label: "Rules" },
  { id: "history", label: "History" },
];
const control = "min-w-11 motion-reduce:transition-none";
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const mobileQuery = "(width < 48rem)";

function subscribeToMobile(callback: () => void) {
  const query = matchMedia(mobileQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function StepSentences({ texts, sampleCount }: { texts?: StepTexts; sampleCount?: number }) {
  if (!texts) return null;
  const rows = [
    ["Who approves", texts.who],
    ["How many must agree", texts.mode],
    ["When this step runs", texts.condition],
    ["Time limit", texts.timeLimit],
    ["If nobody can be found", texts.unresolved],
  ];
  return (
    <dl className="divide-y divide-border">
      {rows.filter(([, sentence]) => sentence).map(([label, sentence]) => (
        <div key={label} className="space-y-1 py-3 first:pt-0 last:pb-0">
          <dt className="font-semibold text-heading">{label}</dt>
          <dd className="break-words text-sm leading-relaxed text-muted-foreground">
            {sentence}
            {label === "Who approves" && sampleCount !== undefined && <p>For the sample on the right this finds {sampleCount} {sampleCount === 1 ? "person" : "people"}.</p>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ApprovalProcessEditor({ processId, canvas = false }: { processId: string; canvas?: boolean }) {
  const { user, isLoading } = useAuth();
  const canView = userHasPermission(user?.permissions ?? [], "APPROVAL_DESIGN_VIEW");
  const query = useSearchParams();
  const router = useRouter();
  const mobile = useSyncExternalStore(subscribeToMobile, () => matchMedia(mobileQuery).matches, () => false);
  const stepTrigger = useRef<HTMLButtonElement>(null);
  const railHeading = useRef<HTMLHeadingElement>(null);
  const canvasRegion = useRef<HTMLDivElement>(null);
  const [dialogTrigger, setDialogTrigger] = useState<HTMLButtonElement | null>(null);
  const draftMenuTrigger = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<"discard" | "move" | "remove" | "publish">();
  const [destination, setDestination] = useState("");
  const leaving = useRef(false);
  const { data, error, refetch } = useQuery({
    queryKey: ["approval-config", "processes", processId],
    queryFn: () => getApprovalProcess(processId),
    enabled: canView,
    retry: false,
    staleTime: Infinity,
    refetchOnReconnect: false,
  });
  const editor = useApprovalDraft(processId, data, !canvas, dialog === "publish");
  const tab = tabs.find(({ id }) => id === query.get("tab"))?.id ?? "route";
  const version = Number(query.get("version"));
  const viewingVersion = Number.isSafeInteger(version) && version > 0;
  const historical = useQuery({
    queryKey: ["approval-config", "version", processId, version],
    queryFn: () => getApprovalVersion(processId, version),
    enabled: Boolean(canView && data && viewingVersion),
    retry: false, staleTime: Infinity,
  });
  const [comparison, setComparison] = useState<{ from: number; to: number | "draft" }>();
  const [lastPreview, setLastPreview] = useState<StoredRoutePreview | null>(() => readRoutePreview(processId));
  const [testedEditVersion, setTestedEditVersion] = useState<number>();
  const [showPreviewCatalog, setShowPreviewCatalog] = useState(false);
  const catalog = useQuery({
    queryKey: ["approval-config", "catalog", data?.process.subjectType],
    queryFn: () => getApprovalCatalog(data!.process.subjectType),
    enabled: Boolean(data && (editor.draft || showPreviewCatalog || tab === "rules")),
    retry: false,
    staleTime: Infinity,
  });
  const { dirty, saving, flush } = editor;
  const guardNavigation = dirty || saving;
  useEffect(() => {
    if (!guardNavigation) return;

    function beforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      void flush();
      event.preventDefault();
      event.returnValue = true;
    }
    async function leave(navigate: () => void) {
      if (leaving.current) return;
      leaving.current = true;
      if (await flush()) navigate();
      leaving.current = false;
    }
    function interceptLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const target = new URL(link.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) return;
      event.preventDefault();
      void leave(() => router.push(target.pathname + target.search + target.hash));
    }

    const navigation = (window as Window & { navigation?: EventTarget & { traverseTo(key: string): unknown } }).navigation;
    function interceptHistory(event: Event) {
      const { navigationType, destination } = event as Event & {
        navigationType: string; destination: { key: string; url: string; sameDocument: boolean };
      };
      if (leaving.current || navigationType !== "traverse" || !event.cancelable || !destination.sameDocument) return;
      if (new URL(destination.url).pathname === location.pathname) return;
      event.preventDefault();
      void leave(() => { navigation?.traverseTo(destination.key); });
    }

    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", interceptLink, true);
    navigation?.addEventListener("navigate", interceptHistory);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", interceptLink, true);
      navigation?.removeEventListener("navigate", interceptHistory);
    };
  }, [guardNavigation, flush, router]);
  const processName = data?.process.name;
  const crumbs = useMemo(() => [
    { label: "Settings", href: "/app/settings" },
    { label: "Approvals", href: "/app/settings/approvals" },
    { label: processName ?? "Details" },
  ], [processName]);
  const live = data?.live;
  const visibleDraft = viewingVersion ? null : editor.draft;
  const displayed = viewingVersion ? historical.data : visibleDraft ?? live;
  const definition = viewingVersion ? historical.data?.definition : editor.definition ?? live?.definition;
  const texts = displayed?.texts;
  const previewTarget = viewingVersion ? historical.data?.versionNo : visibleDraft ? "draft" : live?.versionNo;
  const matchingPreview = lastPreview?.target === previewTarget ? lastPreview : null;
  const stalePreview = Boolean(matchingPreview && definition && (
    previewTarget === "draft" && editor.editVersion !== (testedEditVersion ?? 0)
    || (testedEditVersion === undefined || previewTarget !== "draft")
    && matchingPreview.definitionKey !== previewDefinitionKey(definition)
  ));
  const freshSteps = stalePreview ? undefined : matchingPreview?.result.steps;

  function recordPreview(preview: StoredRoutePreview, editVersion: number) {
    setLastPreview(preview);
    setTestedEditVersion(editVersion);
    writeRoutePreview(processId, preview.target === "draft" && editVersion !== editor.editVersion
      ? { ...preview, definitionKey: "" } : preview);
  }
  const validation = visibleDraft?.validation;
  const requestedStep = definition?.steps.find(({ stepKey }) => stepKey === query.get("step"));
  const selected = requestedStep ?? (!canvas && !mobile ? definition?.steps[0] : undefined);
  const copy = selected && texts?.steps[selected.stepKey];
  const changeCount = editor.changes.data?.items.length;
  const changesLabel = changeCount == null ? "Review and publish" : `Review and publish (${changeCount} ${changeCount === 1 ? "change" : "changes"})`;
  const lastApproval = (step: ApprovalStep) => step.kind === "APPROVAL" &&
    definition?.steps.filter(({ kind }) => kind === "APPROVAL").length === 1;
  const errorMessage = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;

  function setQuery(key: "tab" | "step" | "version", value?: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }

  function selectStep(key?: string, trigger?: HTMLButtonElement) {
    if (trigger) stepTrigger.current = trigger;
    if (!canvas) void editor.flush();
    setQuery("step", key);
  }

  function openDialog(kind: typeof dialog, trigger: HTMLButtonElement) {
    setDialogTrigger(trigger);
    setDestination("");
    setDialog(kind);
  }

  function add(stage: number) {
    if (!definition || !catalog.data) return;
    if (!canvas) void editor.flush();
    const step = newStep(definition.steps, stage, catalog.data);
    editor.edit((current) => ({ ...current, steps: orderSteps([...current.steps, step]) }));
    setQuery("step", canvas && mobile ? undefined : step.stepKey);
    return step.stepKey;
  }

  function changeStep(step: ApprovalStep, patch: Partial<ApprovalStep>) {
    editor.edit((current) => ({
      ...current, steps: current.steps.map((item) =>
        item.stepKey === step.stepKey ? { ...item, ...patch } : item)
    }));
    if (patch.stepKey) setQuery("step", patch.stepKey);
  }

  function panel(step: ApprovalStep) {
    const sampleCount = freshSteps?.find((item) => item.stepKey === step.stepKey)?.approverCount;
    if (!visibleDraft) return <StepSentences texts={copy} sampleCount={sampleCount} />;
    if (!catalog.data) return catalog.isError
      ? <Button variant="outline" className={control} onClick={() => void catalog.refetch()}>Retry catalog</Button>
      : <Skeleton role="status" aria-label="Loading approval choices" className="h-40 motion-reduce:animate-none" />;
    return (
      <fieldset className="min-w-0" disabled={editor.busy || editor.failure?.conflict}>
        <DraftStepPanel key={step.stepKey} step={step} catalog={catalog.data} texts={copy} sampleCount={sampleCount}
          errors={validation?.errors.filter((issue) => issue.stepKey === step.stepKey) ?? []}
          warnings={validation?.warnings.filter((issue) => issue.stepKey === step.stepKey || issue.stepKey == null) ?? []}
          lastApproval={lastApproval(step)} published={Boolean(live?.definition.steps.some((item) => item.stepKey === step.stepKey))}
          usedKeys={definition?.steps.map((item) => item.stepKey) ?? []} update={(patch) => changeStep(step, patch)}
          onMove={(trigger) => openDialog("move", trigger)} onRemove={(trigger) => openDialog("remove", trigger)} />
      </fieldset>
    );
  }

  const currentPath = `/app/settings/approvals/${encodeURIComponent(processId)}`;
  const alternateQuery = new URLSearchParams(query);
  if (canvas) alternateQuery.delete("view");
  else alternateQuery.set("view", "canvas");
  const alternatePath = currentPath + (alternateQuery.size ? `?${alternateQuery}` : "");
  const canAdd = Boolean(visibleDraft && catalog.data && !editor.busy && !editor.failure?.conflict);
  const routeTest = definition && previewTarget !== undefined && (
    <RouteTestPanel key={previewTarget} mobile={mobile} compact={canvas} processId={processId} subjectType={data!.process.subjectType}
      target={previewTarget} definition={definition} editVersion={editor.editVersion}
      catalog={catalog.data} requestCatalog={() => setShowPreviewCatalog(true)}
      retryCatalog={catalog.isError ? () => void catalog.refetch() : undefined} userId={user?.userId ?? ""}
      result={matchingPreview?.result} stale={stalePreview} onResult={recordPreview} />
  );

  const moveStages = selected && definition ? [...new Set(definition.steps.map(({ stageNo }) => stageNo))] : [];
  const moveOptions = selected && definition ? moveStages.flatMap((stageNo) => {
    const peers = definition.steps.filter((step) => step.stageNo === stageNo && step.stepKey !== selected.stepKey);
    return [
      ...(stageNo !== selected.stageNo && peers.length ? [{ value: stageNo, label: `Step ${stageNo} beside ${peers.map(({ name }) => name).join(", ")}` }] : []),
      { value: stageNo + 0.5, label: `A new step after Step ${stageNo}` },
    ];
  }) : [];
  if (moveOptions.length > 0) moveOptions.unshift({ value: 0.5, label: "A new step before Step 1" });

  const versionBanner = viewingVersion && <div className={canvas
    ? "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-muted/50 px-3 text-xs"
    : "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-4 py-3 text-sm"}>
    <p>You are looking at version {version}. {live && `Version ${live.versionNo} is live.`}</p>
    <Button variant={canvas ? "link" : "outline"} className={control} onClick={() => setQuery("version")}>Back to the current route</Button>
    {historical.isError && <p role="alert">Could not load this version. <Button variant="link" className={control} onClick={() => void historical.refetch()}>Retry</Button></p>}
    {historical.isPending && <p role="status">Loading version…</p>}
  </div>;

  return (
    <div data-approval-settings className={canvas
      ? `@container flex w-full min-w-0 flex-col gap-2 p-2 sm:p-3 ${tab === "route" ? "h-full min-h-[20rem]" : ""}`
      : "@container w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8"}>
      <PageBarBreadcrumbs crumbs={crumbs} />
      {isLoading || (canView && !data && !error)
        ? <Skeleton role="status" aria-label="Loading approval route" className="h-64 motion-reduce:animate-none" />
        : !canView ? <p role="alert">You do not have access to approval configuration.</p>
          : !data ? <div role="alert" className="space-y-2"><p>{errorMessage || "Could not load the approval process."}</p><Button variant="outline" className={control} onClick={() => void refetch()}>Retry</Button></div>
            : (
              <>
                {!canvas && <header className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="break-words font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{data.process.name}</h1>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      {live ? <>Live now: version {live.versionNo}, published <time dateTime={live.publishedAt}>{dateFormat.format(new Date(live.publishedAt))}</time></> : "No live version"}
                    </p>
                    {visibleDraft && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <Badge variant="outline" className="border-warning">Editing a draft</Badge>
                      <span role="status" aria-live="polite">
                        {editor.failure?.conflict ? editor.failure.message : editor.failure ? `Not saved: ${editor.failure.message}`
                          : editor.saving || editor.dirty ? "Saving…" : visibleDraft.modifiedAt ? `Draft saved ${timeFormat.format(new Date(visibleDraft.modifiedAt))}` : ""}
                      </span>
                      {editor.failure && <Button variant="link" className={control} disabled={editor.busy} onClick={() => {
                        if (editor.failure?.conflict) void editor.replace("reload");
                        else void editor.flush();
                      }}>{editor.failure.conflict ? "Reload draft" : "Retry"}</Button>}
                    </div>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" className={control}>
                      <Link prefetch={false} href={alternatePath}>Open canvas</Link>
                    </Button>
                    {visibleDraft && <>
                      <Button variant="outline" className={control} disabled={editor.busy || editor.failure?.conflict}
                        onClick={(event) => openDialog("discard", event.currentTarget)}>Discard draft</Button>
                      <Button className={control} disabled={editor.busy || editor.failure?.conflict} onClick={async (event) => {
                        const trigger = event.currentTarget;
                        if (await editor.flush()) openDialog("publish", trigger);
                      }}>{changesLabel}</Button>
                    </>}
                  </div>
                </header>}
                {!canvas && visibleDraft && editor.changes.isError && <p role="alert" className="text-sm text-destructive">
                  Could not load draft changes. <Button variant="link" className={control} onClick={() => void editor.changes.refetch()}>Retry changes</Button>
                </p>}
                {!editor.draft && editor.failure && <p role="alert" className="text-sm text-destructive">{editor.failure.message}</p>}
                {!canvas && !viewingVersion && !editor.draft && (live || data.canManage) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted px-4 py-3 text-sm">
                    {live && <p>This is the live route. To change it, start a draft.</p>}
                    {data.canManage && <Button disabled={editor.busy} className={control} onClick={() => void editor.replace("start")}>Edit route</Button>}
                  </div>
                )}
                {!canvas && versionBanner}
                <Tabs value={tab} onValueChange={(value) => { void editor.flush(); setQuery("tab", value); }} activationMode="manual"
                  className={canvas && tab === "route" ? "min-h-0 min-w-0 flex-1 gap-2" : "min-w-0 gap-4"}>
                  {canvas ? (
                    <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-xl border border-border bg-card px-2 sm:px-3 @min-[64rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @min-[64rem]:gap-x-4">
                      <div className="min-w-0 py-2">
                        <h1 className="truncate font-display text-sm font-bold text-foreground sm:text-base" title={data.process.name}>{data.process.name}</h1>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          {visibleDraft ? <>
                            <span className="font-semibold text-foreground">Draft</span>
                            <span role="status">{editor.failure ? "Save failed" : editor.saving || editor.dirty ? "Saving…" : visibleDraft.modifiedAt ? `Saved ${timeFormat.format(new Date(visibleDraft.modifiedAt))}` : ""}</span>
                          </> : <span>{viewingVersion ? `Version ${version}` : live ? `Live · v${live.versionNo}` : "No live version"}</span>}
                        </div>
                      </div>

                      <TabsList aria-label="Approval configuration" className="order-last col-span-2 justify-between gap-0 border-t border-b-0 sm:gap-0 @min-[64rem]:order-none @min-[64rem]:col-span-1 @min-[64rem]:border-t-0">
                        {tabs.map(({ id, label }) => <TabsTrigger key={id} value={id}
                          className={`${control} flex-1 px-2 text-xs @min-[64rem]:px-3 motion-reduce:after:transition-none`}>{label}</TabsTrigger>)}
                      </TabsList>

                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <Button asChild variant="ghost" size="sm" className={`${control} px-2`}>
                          <Link prefetch={false} href={alternatePath} aria-label="List view" title="List view"><List aria-hidden="true" /><span className="hidden sm:inline">List view</span></Link>
                        </Button>
                        {!viewingVersion && !editor.draft && data.canManage &&
                          <Button disabled={editor.busy} size="sm" className={control} onClick={() => void editor.replace("start")}>Edit route</Button>}
                        {visibleDraft && <>
                          <Button size="sm" className={control} disabled={editor.busy || editor.failure?.conflict} onClick={async (event) => {
                            const trigger = event.currentTarget;
                            if (await editor.flush()) openDialog("publish", trigger);
                          }}><span className="hidden sm:inline">{changesLabel}</span><span className="sm:hidden">Review</span></Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button ref={draftMenuTrigger} type="button" variant="ghost" size="icon" className={control} aria-label="Draft actions">
                                <MoreHorizontal aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="min-h-11" disabled={editor.busy || editor.failure?.conflict}
                                onSelect={() => { setDialogTrigger(draftMenuTrigger.current); setDialog("discard"); }}>Discard draft</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>}
                      </div>
                      {visibleDraft && editor.failure && <div role="alert" className="order-last col-span-full flex flex-wrap items-center gap-x-2 text-xs text-destructive">
                        <span>{editor.failure.message}</span>
                        <Button variant="link" className={control} disabled={editor.busy} onClick={() => {
                          if (editor.failure?.conflict) void editor.replace("reload");
                          else void editor.flush();
                        }}>{editor.failure.conflict ? "Reload draft" : "Retry"}</Button>
                      </div>}
                    </header>
                  ) : (
                    <TabsList aria-label="Approval configuration" className="gap-2 px-1">
                      {tabs.map(({ id, label }) => <TabsTrigger key={id} value={id} className={`${control} px-3 text-xs font-semibold data-[state=active]:bg-primary/[0.04] data-[state=active]:text-primary sm:px-4 motion-reduce:after:transition-none`}>{label}</TabsTrigger>)}
                    </TabsList>
                  )}
                  {canvas && versionBanner}
                  <TabsContent value="route" className={canvas ? "min-h-0 data-[state=active]:flex data-[state=active]:flex-col" : undefined}>
                    {definition && texts && (canvas ? (
                      <div ref={canvasRegion} tabIndex={-1} className="flex min-h-0 min-w-0 flex-1 flex-col">
                        <ApprovalRouteCanvas definition={definition} mobile={mobile} texts={texts} validation={validation}
                          selectedStep={selected?.stepKey} onSelectStep={selectStep}
                          onAddStep={canAdd ? (stage) => add(stage + 0.5) : undefined}
                          onAddBeside={canAdd ? add : undefined} test={routeTest}
                          inspector={!mobile && selected && <section aria-label="Step details"
                            className="max-h-full overflow-y-auto overscroll-contain rounded-xl border border-border bg-card shadow-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 motion-safe:duration-200">
                            <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-card py-1 pl-4 pr-1">
                              <h2 className="min-w-0 break-words text-base font-semibold text-heading">{selected.name}</h2>
                              <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Close step details"
                                onClick={() => { selectStep(); (stepTrigger.current?.isConnected ? stepTrigger.current : (canvasRegion.current ?? railHeading.current))?.focus({ preventScroll: true }); }}>
                                <X aria-hidden="true" />
                              </Button>
                            </header>
                            <div className="p-4">{panel(selected)}</div>
                          </section>}
                        />
                        {visibleDraft && !catalog.data && <div className="mt-2">
                          {catalog.isError ? <Button variant="outline" className={control} onClick={() => void catalog.refetch()}>Retry catalog</Button>
                            : <p role="status" className="text-sm text-muted-foreground">Loading approval choices…</p>}
                        </div>}
                      </div>
                    ) : (
                      <div className="grid min-w-0 items-start gap-6 md:max-[1439px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @[60rem]:max-[1439px]:grid-cols-[25rem_minmax(0,1fr)] min-[1440px]:grid-cols-[minmax(16rem,25rem)_minmax(0,1fr)_21.25rem]">
                        <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5">
                          <h2 ref={railHeading} tabIndex={-1} className="mb-5 text-lg font-semibold text-heading">Route</h2>
                          <RouteRail definition={definition} texts={texts} selectedStep={selected?.stepKey}
                            validation={validation} onSelectStep={selectStep}
                            onAddStep={visibleDraft && catalog.data && !editor.busy && !editor.failure?.conflict ? (stage) => add(stage + 0.5) : undefined}
                            onAddBeside={visibleDraft && catalog.data && !editor.busy && !editor.failure?.conflict ? add : undefined} />
                        </section>
                        <div className="hidden min-w-0 md:block">
                          {selected && <section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5">
                            <h2 className="break-words text-lg font-semibold text-heading">{selected.name}</h2>
                            {!mobile && panel(selected)}
                          </section>}
                        </div>
                        {routeTest && <div className="min-w-0 md:col-start-2 min-[1440px]:col-start-3">{routeTest}</div>}
                      </div>
                    ))}
                  </TabsContent>
                  <TabsContent value="used-for">
                    {definition && texts && <ApprovalBindings bindings={definition.bindings} texts={texts}
                      warnings={validation?.warnings.filter(({ code }) => code === "W1" || code === "W5") ?? []}
                      errors={validation?.errors ?? []} catalog={catalog.data}
                      update={visibleDraft && !editor.busy && !editor.failure?.conflict
                        ? (bindings) => editor.edit((draft) => ({ ...draft, bindings })) : undefined} />}
                  </TabsContent>
                  <TabsContent value="rules">
                    {definition && (catalog.data ? <ApprovalRules settings={definition.settings} catalog={catalog.data}
                      issues={validation?.errors ?? []} update={visibleDraft && !editor.busy && !editor.failure?.conflict
                        ? (patch) => editor.edit((draft) => ({ ...draft, settings: { ...draft.settings, ...patch } })) : undefined} />
                      : catalog.isError ? <Button variant="outline" className={control} onClick={() => void catalog.refetch()}>Retry catalog</Button>
                        : <Skeleton role="status" aria-label="Loading approval choices" className="h-40 motion-reduce:animate-none" />)}
                  </TabsContent>
                  <TabsContent value="history">
                    {tab === "history" && <ApprovalHistory processId={processId} liveVersion={live?.versionNo}
                      canManage={data.canManage} hasDraft={Boolean(editor.draft)} comparison={comparison} onCompare={setComparison}
                      onView={(versionNo) => { setQuery("version", String(versionNo)); setQuery("step"); setQuery("tab", "route"); }}
                      onRestore={async (versionNo) => {
                        if (!await editor.replace("restore", versionNo)) return false;
                        setQuery("version"); setQuery("step"); setQuery("tab", "route");
                        return true;
                      }} />}
                  </TabsContent>
                </Tabs>
                <Dialog open={Boolean(mobile && requestedStep && tab === "route")} onOpenChange={(open) => { if (!open) selectStep(); }}>
                  {requestedStep && (
                    <DialogContent className={canvas
                      ? "!inset-x-2 !bottom-[max(0.5rem,env(safe-area-inset-bottom))] !top-auto !w-auto !max-w-none !translate-x-0 !translate-y-0 max-h-[85dvh] content-start overflow-y-auto overscroll-contain [&>button:last-child]:size-11"
                      : "!inset-0 !h-dvh !w-full !max-w-none !translate-x-0 !translate-y-0 content-start overflow-y-auto rounded-none [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none"}
                      onCloseAutoFocus={(event) => {
                        if (dialog) { event.preventDefault(); return; }
                        event.preventDefault();
                        (stepTrigger.current ?? canvasRegion.current ?? railHeading.current)?.focus({ preventScroll: true });
                      }} aria-describedby={undefined}>
                      <DialogHeader className="pr-12 text-left">
                        <DialogTitle className="break-words">{requestedStep.name}</DialogTitle>
                      </DialogHeader>
                      {mobile && panel(requestedStep)}
                    </DialogContent>
                  )}
                </Dialog>
                {dialog === "publish" && visibleDraft && <ReviewApprovalDraft changes={editor.changes.data}
                  issues={validation?.errors ?? []} liveVersion={live?.versionNo} basedOn={visibleDraft.basedOnVersionNo}
                  tested={!stalePreview ? matchingPreview?.result : undefined}
                  loading={editor.changes.isPending} retry={() => void editor.changes.refetch()}
                  onClose={() => setDialog(undefined)} onFocusReturn={() => {
                    const trigger = dialogTrigger;
                    (trigger?.isConnected ? trigger : (canvasRegion.current ?? railHeading.current))?.focus({ preventScroll: true });
                  }}
                  onIssue={(key) => { setDialog(undefined); setQuery("tab", "route"); selectStep(key); }}
                  onPublish={async (note) => { await editor.publish(note); setQuery("tab", "route"); }}
                  onReload={() => editor.replace("reload")}
                  onReviewLive={async (versionNo) => {
                    if (!await editor.replace("reload")) return false;
                    setComparison({ from: visibleDraft.basedOnVersionNo ?? live?.versionNo ?? versionNo, to: versionNo });
                    setQuery("tab", "history");
                    return true;
                  }}
                  onStartNew={async (versionNo) => {
                    if (!await editor.replace("restore", versionNo)) return false;
                    setQuery("step"); setQuery("tab", "route");
                    return true;
                  }} />}
                <Dialog open={dialog === "move"} onOpenChange={(open) => { if (!open && !editor.busy) setDialog(undefined); }}>
                  <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-auto [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none"
                    onCloseAutoFocus={(event) => {
                      event.preventDefault();
                      const trigger = dialogTrigger;
                      (trigger?.isConnected ? trigger : (canvasRegion.current ?? railHeading.current))?.focus({ preventScroll: true });
                    }}>
                    {dialog === "move" && selected && <>
                      <DialogHeader>
                        <DialogTitle>Move {selected.name} to:</DialogTitle>
                        <DialogDescription className="sr-only">Choose a destination.</DialogDescription>
                      </DialogHeader>
                      <RadioGroup aria-label="Destination" value={destination} onValueChange={setDestination} className="gap-0">
                        {moveOptions.map(({ value, label }) => (
                          <label key={value} className="flex min-h-11 items-center gap-3 border-b border-border py-2 text-sm">
                            <RadioGroupItem value={String(value)} />{label}
                          </label>
                        ))}
                      </RadioGroup>
                      <DialogFooter>
                        <Button variant="outline" className={control} onClick={() => setDialog(undefined)}>Keep editing</Button>
                        <Button className={control} disabled={!destination} onClick={() => {
                          editor.edit((current) => ({
                            ...current,
                            steps: orderSteps([...current.steps.filter((step) => step.stepKey !== selected.stepKey), { ...selected, stageNo: Number(destination) }]),
                          }));
                          setDialog(undefined);
                        }}>Move</Button>
                      </DialogFooter>
                    </>}
                  </DialogContent>
                </Dialog>
                <AlertDialog anchor={dialogTrigger} open={dialog === "discard" || dialog === "remove"} onOpenChange={(open) => { if (!open && !editor.busy) setDialog(undefined); }}>
                  <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-auto [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none"
                    onCloseAutoFocus={(event) => {
                      event.preventDefault();
                      const trigger = dialogTrigger;
                      (trigger?.isConnected ? trigger : (canvasRegion.current ?? railHeading.current))?.focus({ preventScroll: true });
                    }}>
                    {dialog === "discard" && <>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Discard the draft?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {changeCount == null ? "Your draft changes are lost." : changeCount === 1 ? "Your 1 change is lost." : `Your ${changeCount} changes are lost.`}
                          {live && ` Version ${live.versionNo} stays live.`}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <Button data-confirm-cancel="" variant="outline" className={control} disabled={editor.busy} onClick={() => setDialog(undefined)}>Keep editing</Button>
                        <Button variant="destructive" className={control} disabled={editor.busy} onClick={async () => {
                          const discarded = await editor.replace("discard");
                          setDialog(undefined);
                          if (discarded) setQuery("step");
                        }}>Discard draft</Button>
                      </AlertDialogFooter>
                    </>}
                    {dialog === "remove" && selected && <>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {selected.name} from the draft?</AlertDialogTitle>
                        <AlertDialogDescription className="sr-only">Remove step</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <Button data-confirm-cancel="" variant="outline" className={control} onClick={() => setDialog(undefined)}>Keep editing</Button>
                        <Button variant="destructive" className={control} disabled={lastApproval(selected)} onClick={() => {
                          if (lastApproval(selected)) return;
                          editor.edit((current) => ({ ...current, steps: orderSteps(current.steps.filter((step) => step.stepKey !== selected.stepKey)) }));
                          selectStep();
                          setDialog(undefined);
                        }}>Remove step</Button>
                      </AlertDialogFooter>
                    </>}
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
    </div>
  );
}
