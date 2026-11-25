"use client";

import { useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuth } from "@/context/AuthContext";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApprovalProcess } from "@/lib/approval-config/api";
import type { StepTexts } from "@/lib/approval-config/types";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { RouteRail } from "./RouteRail";

const tabs = [
  { id: "route", label: "Route" },
  { id: "used-for", label: "Used for" },
  { id: "rules", label: "Rules" },
  { id: "history", label: "History" },
];
const control = "min-h-11 min-w-11 motion-reduce:transition-none";
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const mobileQuery = "(width < 48rem)";

function subscribeToMobile(callback: () => void) {
  const query = matchMedia(mobileQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function StepSentences({ texts }: { texts?: StepTexts }) {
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
          <dd className="break-words text-sm leading-relaxed text-muted-foreground">{sentence}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ApprovalProcessEditor({ processId }: { processId: string }) {
  const { user, isLoading } = useAuth();
  const canView = userHasPermission(user?.permissions ?? [], "APPROVAL_DESIGN_VIEW");
  const query = useSearchParams();
  const mobile = useSyncExternalStore(subscribeToMobile, () => matchMedia(mobileQuery).matches, () => false);
  const stepTrigger = useRef<HTMLButtonElement>(null);
  const railHeading = useRef<HTMLHeadingElement>(null);
  const { data, error, refetch } = useQuery({
    queryKey: ["approval-config", "processes", processId],
    queryFn: () => getApprovalProcess(processId),
    enabled: canView,
    retry: false,
  });
  const tab = tabs.find(({ id }) => id === query.get("tab"))?.id ?? "route";
  const live = data?.live;
  const requestedStep = live?.definition.steps.find(({ stepKey }) => stepKey === query.get("step"));
  const selected = requestedStep ?? (!mobile ? live?.definition.steps[0] : undefined);
  const copy = selected && live?.texts.steps[selected.stepKey];
  const errorMessage = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;

  function setQuery(key: "tab" | "step", value?: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }

  return (
    <main className="@container mx-auto w-full min-w-0 max-w-screen-2xl space-y-5 px-4 py-6 sm:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild><Link prefetch={false} href="/app/settings" className="inline-flex min-h-11 min-w-11 items-center">Settings</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink asChild><Link prefetch={false} href="/app/settings/approvals" className="inline-flex min-h-11 min-w-11 items-center">Approvals</Link></BreadcrumbLink></BreadcrumbItem>
          {data && <><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{data.process.name}</BreadcrumbPage></BreadcrumbItem></>}
        </BreadcrumbList>
      </Breadcrumb>
      {isLoading || (canView && !data && !error)
        ? <Skeleton role="status" aria-label="Loading approval route" className="h-64 motion-reduce:animate-none" />
        : !canView ? <p role="alert">You do not have access to approval configuration.</p>
          : !data ? <div role="alert" className="space-y-2"><p>{errorMessage || "Could not load the approval process."}</p><Button variant="outline" className={control} onClick={() => void refetch()}>Retry</Button></div>
            : (
              <>
                <header className="space-y-2">
                  <h1 className="break-words text-2xl font-semibold tracking-tight text-heading">{data.process.name}</h1>
                  <p className="text-sm text-muted-foreground">
                    {live ? <>Live now: version {live.versionNo}, published <time dateTime={live.publishedAt}>{dateFormat.format(new Date(live.publishedAt))}</time></> : "No live version"}
                  </p>
                </header>
                {live && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted px-4 py-3 text-sm">
                    <p>This is the live route. To change it, start a draft.</p>
                    {data.canManage && <Button disabled className={control}>Edit route</Button>}
                  </div>
                )}
                <Tabs value={tab} onValueChange={(value) => setQuery("tab", value)} activationMode="manual" className="min-w-0 gap-4">
                  <TabsList aria-label="Approval configuration" className="gap-3 px-1 sm:gap-8">
                    {tabs.map(({ id, label }) => <TabsTrigger key={id} value={id} className={`${control} px-1 motion-reduce:after:transition-none`}>{label}</TabsTrigger>)}
                  </TabsList>
                  <TabsContent value="route">
                    {live && (
                      <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @[60rem]:grid-cols-[25rem_minmax(0,1fr)] @[80.75rem]:grid-cols-[25rem_minmax(32.5rem,1fr)_21.25rem]">
                        <section className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5">
                          <h2 ref={railHeading} tabIndex={-1} className="mb-5 text-lg font-semibold text-heading">Route</h2>
                          <RouteRail definition={live.definition} texts={live.texts} selectedStep={selected?.stepKey} onSelectStep={(key, trigger) => {
                            stepTrigger.current = trigger;
                            setQuery("step", key);
                          }} />
                        </section>
                        {selected && (
                          <section className="hidden min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 md:block">
                            <h2 className="break-words text-lg font-semibold text-heading">{selected.name}</h2>
                            <StepSentences texts={copy} />
                          </section>
                        )}
                        <div className="hidden @[80.75rem]:block" />
                      </div>
                    )}
                  </TabsContent>
                  <TabsContent value="used-for">
                    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
                      <h2 className="text-lg font-semibold text-heading">Used for</h2>
                      {live && <ul className="divide-y divide-border">{live.definition.bindings.map((binding, index) => {
                        const sentence = live.texts.bindings[binding.bindingId ?? index];
                        return sentence && <li key={binding.bindingId ?? index} className="py-3 text-sm">{sentence}</li>;
                      })}</ul>}
                    </section>
                  </TabsContent>
                  <TabsContent value="rules"><h2 className="text-lg font-semibold text-heading">Rules</h2></TabsContent>
                  <TabsContent value="history"><h2 className="text-lg font-semibold text-heading">History</h2></TabsContent>
                </Tabs>
                <Dialog open={Boolean(mobile && requestedStep && tab === "route")} onOpenChange={(open) => { if (!open) setQuery("step"); }}>
                  {requestedStep && (
                    <DialogContent className="!inset-0 !h-dvh !w-full !max-w-none !translate-x-0 !translate-y-0 content-start overflow-y-auto rounded-none [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none"
                      onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        (stepTrigger.current ?? railHeading.current)?.focus({ preventScroll: true });
                      }} aria-describedby={undefined}>
                      <DialogHeader className="pr-12 text-left">
                        <DialogTitle className="break-words">{requestedStep.name}</DialogTitle>
                      </DialogHeader>
                      <StepSentences texts={copy} />
                    </DialogContent>
                  )}
                </Dialog>
              </>
            )}
    </main>
  );
}
