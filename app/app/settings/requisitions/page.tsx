"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getRequisitionSettings, getRequisitionSettingsHistory, saveRequisitionSettings } from "@/lib/requisition-settings/api";
import type { SettingItem, SettingsError, SettingValue } from "@/lib/requisition-settings/types";

const settingsKey = ["requisition-settings"] as const;
const historyKey = ["requisition-settings-history"] as const;
const controlSize = "min-h-11 min-w-11 motion-reduce:transition-none";
const selectSize = `${controlSize} motion-reduce:[&_svg]:transition-none`;
const dialogSize = "max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none";
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function display(value: SettingValue, item?: SettingItem) {
  if (typeof value === "boolean") return value ? "On" : "Off";
  return item?.options?.find((option) => option.value === value)?.label ?? String(value);
}

function settingValue(item: SettingItem, input: SettingValue) {
  if (item.type !== "INTEGER" && item.type !== "DECIMAL") return input;
  return String(input).trim() === "" ? NaN : Number(input);
}

function validate(item: SettingItem, value: SettingValue) {
  if (typeof value === "number" && (!Number.isFinite(value) || (item.type === "INTEGER" && !Number.isInteger(value)))) {
    return item.type === "INTEGER" ? "Enter a whole number." : "Enter a number.";
  }
  const size = typeof value === "string" ? value.length : value;
  if (typeof size !== "boolean") {
    if (item.min != null && size < item.min) return `Minimum ${item.min}${typeof value === "string" ? " characters" : ""}.`;
    if (item.max != null && size > item.max) return `Maximum ${item.max}${typeof value === "string" ? " characters" : ""}.`;
  }
  if (item.pattern && !new RegExp(item.pattern).test(String(value))) return `Use the format ${item.pattern}.`;
}

function SettingControl({ item, value, disabled, error, describedBy, onChange }: {
  item: SettingItem;
  value: SettingValue;
  disabled: boolean;
  error?: string;
  describedBy: string;
  onChange: (value: SettingValue) => void;
}) {
  const id = `setting-${item.key}`;
  const props = { id, disabled, "aria-describedby": describedBy, "aria-invalid": Boolean(error) };
  if (item.type === "BOOLEAN") {
    return (
      <div className="flex items-center gap-3">
        <Switch {...props} checked={value === true} onCheckedChange={onChange}
          className="before:absolute before:-inset-2 before:min-h-11 before:min-w-11 before:content-[''] motion-reduce:transition-none [&_[data-slot=switch-thumb]]:motion-reduce:transition-none" />
        <span>{display(value)}</span>
      </div>
    );
  }
  if (item.type === "ENUM") {
    return (
      <Select value={String(value)} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger {...props} className={`w-full ${selectSize}`}><SelectValue /></SelectTrigger>
        <SelectContent className="motion-reduce:animate-none">
          {item.options?.map((option) => <SelectItem key={option.value} value={option.value} className="min-h-11">{option.label}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  }
  const numeric = item.type === "INTEGER" || item.type === "DECIMAL";
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Input {...props} type={numeric ? "number" : "text"} value={String(value)}
        min={numeric ? item.min ?? undefined : undefined} max={numeric ? item.max ?? undefined : undefined}
        step={numeric ? item.step ?? (item.type === "INTEGER" ? 1 : "any") : undefined}
        pattern={!numeric ? item.pattern ?? undefined : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`min-w-0 ${controlSize} ${numeric ? "text-right tabular-nums" : ""}`} />
      {item.unit && <span className="text-muted-foreground">{item.unit}</span>}
    </div>
  );
}

function HistoryDialog({ items }: { items: SettingItem[] }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const { data, isError, isPending, refetch } = useQuery({
    queryKey: [...historyKey, filter, page],
    queryFn: () => getRequisitionSettingsHistory(filter, page),
    enabled: open,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : page;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" className={controlSize}>View history</Button></DialogTrigger>
      <DialogContent className={dialogSize}>
        <DialogHeader className="pr-12 text-left">
          <DialogTitle>Settings history</DialogTitle>
          <DialogDescription>Filter by setting</DialogDescription>
        </DialogHeader>
        <Select value={filter || "all"} onValueChange={(value) => { setFilter(value === "all" ? "" : value); setPage(1); }}>
          <SelectTrigger aria-label="Filter by setting" className={`w-full sm:w-72 ${selectSize}`}><SelectValue /></SelectTrigger>
          <SelectContent className="motion-reduce:animate-none">
            <SelectItem value="all" className="min-h-11">All settings</SelectItem>
            {items.map((item) => <SelectItem key={item.key} value={item.key} className="min-h-11">{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
        {isPending && <Skeleton role="status" aria-label="Loading history" className="h-24 motion-reduce:animate-none" />}
        {isError && <div role="alert">Could not load settings history. <Button variant="outline" className={controlSize} onClick={() => void refetch()}>Retry</Button></div>}
        {data && (
          <>
            {data.items.length === 0 && <p className="text-sm text-muted-foreground">No changes to show.</p>}
            <ol className="divide-y divide-border">
              {data.items.map((batch) => (
                <li key={batch.batchId} className="space-y-2 py-4 text-sm">
                  <p className="font-semibold"><time dateTime={batch.changedAt}>{dateFormat.format(new Date(batch.changedAt))}</time> · {batch.changedBy.displayName}</p>
                  <p className="whitespace-pre-wrap break-words">{batch.reason}</p>
                  <ul className="space-y-1 text-muted-foreground">
                    {batch.changes.map((change) => (
                      <li key={change.key} className="break-words">{change.label}: {display(change.oldValue)} → {display(change.newValue)}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </>
        )}
        {(page > 1 || pages > 1) && (
          <DialogFooter className="items-center">
            <span role="status" className="mr-auto text-sm tabular-nums">Page {page} of {pages}</span>
            <Button variant="outline" className={controlSize} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" className={controlSize} disabled={!data || page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function RequisitionSettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useQuery({
    queryKey: settingsKey,
    queryFn: getRequisitionSettings,
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const [edits, setEdits] = useState<Record<string, SettingValue>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmReason, setConfirmReason] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [leaveAction, setLeaveAction] = useState<(() => void) | null>(null);
  const leaving = useRef(false);
  const [groupCode, setGroupCode] = useState("");
  const reviewTrigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const leaveTrigger = useRef<HTMLElement | null>(null);

  const groups = data?.groups ?? [];
  const groupCodes = groups.map((group) => group.code).join("|");
  const items = groups.flatMap((group) => group.items);
  const byKey = new Map(items.map((item) => [item.key, item]));
  const changes = items.flatMap((item) => {
    if (!(item.key in edits)) return [];
    const value = settingValue(item, edits[item.key]);
    return value === item.value ? [] : [{ item, value }];
  });
  const editErrors = new Map(changes.map(({ item, value }) => [item.key, validate(item, value)]));
  const dirty = Boolean(data?.canManage && changes.length);
  const changeCountByGroup = groups.map((group) => group.items.filter((item) => editErrors.has(item.key)).length);
  const invalidChanges = changes.filter(({ item }) => serverErrors[item.key] || editErrors.get(item.key));
  const invalid = invalidChanges.length > 0;
  const blockedReason = invalid
    ? `Fix ${invalidChanges.map(({ item }) => `“${item.label}”`).join(", ")} before you can save.`
    : needsReload ? "Reload the latest settings before you can save." : "";
  const saveLabel = `Save ${changes.length} ${changes.length === 1 ? "change" : "changes"}`;

  useEffect(() => {
    const codes = groupCodes.split("|").filter(Boolean);
    if (!codes.length) return;
    const sections = codes
      .map((code) => document.getElementById(`group-${code}`))
      .filter((section): section is HTMLElement => Boolean(section));
    if (!sections.length) return;
    const scroller = document.getElementById("main-content");
    const scrollTarget: HTMLElement | Window = scroller ?? window;
    let frame = 0;
    function update() {
      frame = 0;
      const threshold = (scroller ? scroller.getBoundingClientRect().top : 0) + 120;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= threshold) current = section;
      }
      const atBottom = scroller
        ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = sections[sections.length - 1];
      setGroupCode(current.id.replace(/^group-/, ""));
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      scrollTarget.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [groupCodes]);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    function interceptLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      event.preventDefault();
      leaveTrigger.current = link;
      setLeaveAction(() => () => router.push(url.pathname + url.search + url.hash));
    }
    // The Navigation API can cancel same-document history traversals where supported.
    const navigation = (window as Window & { navigation?: EventTarget & { traverseTo(key: string): unknown } }).navigation;
    function interceptHistory(event: Event) {
      const { navigationType, destination } = event as Event & {
        navigationType: string;
        destination: { key: string; url: string; sameDocument: boolean };
      };
      if (leaving.current || navigationType !== "traverse" || !event.cancelable || !destination.sameDocument) return;
      const url = new URL(destination.url);
      if (url.pathname === location.pathname && url.search === location.search) return;
      event.preventDefault();
      leaveTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setLeaveAction(() => () => { navigation?.traverseTo(destination.key); });
    }
    navigation?.addEventListener("navigate", interceptHistory);
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", interceptLink, true);
    return () => {
      navigation?.removeEventListener("navigate", interceptHistory);
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", interceptLink, true);
    };
  }, [dirty, router]);

  function edit(key: string, value?: SettingValue) {
    setEdits((previous) => {
      const next = { ...previous };
      if (value === undefined) delete next[key];
      else next[key] = value;
      return next;
    });
    setServerErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([errorKey]) =>
      errorKey !== key && !data?.crossRules.some((rule) => rule.keys.includes(key) && rule.keys.includes(errorKey)),
    )));
  }

  function closeReview() {
    setReviewOpen(false);
    setConfirmReason(false);
    setReason("");
  }

  async function reloadAfterConflict() {
    const latest = await getRequisitionSettings();
    queryClient.setQueryData(settingsKey, latest);
    setNeedsReload(false);
  }

  async function save() {
    if (!data?.canManage || invalid || needsReload || saving || !changes.length || reason.trim().length < 3 || reason.trim().length > 300) return;
    setSaving(true);
    setNotice("");
    try {
      const saved = await saveRequisitionSettings({
        revision: data.revision,
        reason: reason.trim(),
        changes: changes.map(({ item, value }) => ({ key: item.key, value })),
      });
      queryClient.setQueryData(settingsKey, saved);
      void queryClient.invalidateQueries({ queryKey: historyKey, refetchType: "none" });
      setEdits({});
      setServerErrors({});
      closeReview();
      toast.success("Settings saved.");
    } catch (error) {
      const problem = isAxiosError<SettingsError>(error) ? error.response?.data : undefined;
      if (problem?.code === "SETTINGS_CHANGED") {
        closeReview();
        setEdits(Object.fromEntries(changes.map(({ item }) => [item.key, edits[item.key]])));
        setNeedsReload(true);
        setNotice("Someone saved settings while you were editing. Your changes are kept; check them against the new values.");
        try { await reloadAfterConflict(); } catch { /* Retry is available beside the conflict notice. */ }
      } else if (problem?.code === "SETTINGS_INVALID" && problem.details?.errors) {
        setServerErrors(Object.fromEntries(problem.details.errors.map(({ key, message }) => [key, message])));
        setNotice(problem.message);
        closeReview();
      } else {
        setNotice(problem?.message || "Could not save settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div data-approval-settings className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Requisition settings</h1>
          {data?.lastChange && <p className="mt-1 text-xs text-muted-foreground sm:text-sm">Last changed <time dateTime={data.lastChange.at}>{dateFormat.format(new Date(data.lastChange.at))}</time> by {data.lastChange.by.displayName}</p>}
        </div>
        {data && <HistoryDialog items={items} />}
      </header>

      {!data && (isError
        ? <p role="alert">Could not load requisition settings. <Button variant="outline" className={controlSize} onClick={() => void refetch()}>Retry</Button></p>
        : <Skeleton role="status" aria-label="Loading requisition settings" className="h-56 motion-reduce:animate-none" />)}

      {data?.links.length ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-border bg-card px-4 py-2 text-sm">
          <p>Who approves a requisition is set in Approvals.</p>
          {data.links.map((link) => <Button key={link.href} asChild variant="link" className={`${controlSize} text-foreground underline h-auto whitespace-normal px-0 text-left`}><Link href={link.href} prefetch={false}>{link.label}</Link></Button>)}
        </div>
      ) : null}

      {notice && !reviewOpen && (
        <div role="alert" className="rounded-xl border border-border bg-muted p-4 text-sm">
          {notice}
          {needsReload && !saving && <Button variant="outline" className={`ml-2 ${controlSize}`} onClick={async () => {
            setSaving(true);
            try { await reloadAfterConflict(); } catch { setNotice("Could not reload settings. Your changes are kept."); }
            finally { setSaving(false); }
          }}>Retry</Button>}
        </div>
      )}

      {groups.length > 0 && (
        <div className="grid min-w-0 gap-5 md:grid-cols-[clamp(11rem,18%,18rem)_minmax(0,1fr)]">
          <nav aria-label="Setting groups" className="md:sticky md:top-4 md:self-start">
            <div className="md:hidden">
              <Select value={groupCode || groups[0].code} onValueChange={(code) => {
                setGroupCode(code);
                const section = document.getElementById(`group-${code}`);
                section?.focus({ preventScroll: true });
                section?.scrollIntoView();
              }}>
                <SelectTrigger aria-label="Setting groups" className={`w-full ${selectSize}`}><SelectValue /></SelectTrigger>
                <SelectContent className="motion-reduce:animate-none">
                  {groups.map((group, index) => (
                    <SelectItem key={group.code} value={group.code} className="min-h-11">
                      {group.name}{changeCountByGroup[index] > 0 && ` · ${changeCountByGroup[index]} changed`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ul className="hidden space-y-1 border-l border-border md:block">
              {groups.map((group, index) => {
                const count = changeCountByGroup[index];
                const active = (groupCode || groups[0].code) === group.code;
                return <li key={group.code}>
                  <a href={`#group-${group.code}`} onClick={() => setGroupCode(group.code)} aria-current={active ? "location" : undefined}
                    className={`flex min-h-11 flex-wrap items-center gap-x-2 rounded-r-md px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring ${active ? "bg-muted font-semibold" : "hover:bg-muted"}`}>
                    {group.name}{count > 0 && <Badge variant="secondary">{count} changed</Badge>}
                  </a>
                </li>;
              })}
            </ul>
          </nav>
          <div className="min-w-0 space-y-5">
            {groups.map((group) => (
              <section key={group.code} id={`group-${group.code}`} tabIndex={-1} aria-labelledby={`heading-${group.code}`}
                className="scroll-mt-4 rounded-xl border border-border bg-card focus-visible:ring-2 focus-visible:ring-ring">
                <header className="space-y-1 border-b border-border px-4 py-4 sm:px-5">
                  <h2 id={`heading-${group.code}`} className="text-lg font-semibold text-heading">{group.name}</h2>
                  {group.description && <p className="text-sm text-muted-foreground">{group.description}</p>}
                </header>
                <div className="divide-y divide-border">
                  {group.items.map((item) => {
                    const parent = item.dependsOn && byKey.get(item.dependsOn.key);
                    const disabled = Boolean(parent && item.dependsOn && settingValue(parent, edits[parent.key] ?? parent.value) !== item.dependsOn.equals);
                    const changed = editErrors.has(item.key);
                    const error = serverErrors[item.key] || editErrors.get(item.key);
                    const descriptionId = `help-${item.key}`;
                    const errorId = `error-${item.key}`;
                    const limits = [item.min == null ? "" : `Minimum ${item.min}`, item.max == null ? "" : `Maximum ${item.max}`, item.pattern ? `Format ${item.pattern}` : ""].filter(Boolean).join(" · ");
                    return (
                      <div key={item.key} className={`grid min-w-0 gap-3 px-4 py-4 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] sm:px-5 ${disabled ? "bg-muted/35" : ""}`}>
                        <div className="min-w-0 space-y-1">
                          {data?.canManage ? <Label htmlFor={`setting-${item.key}`} className="font-semibold leading-snug">{item.label}</Label> : <p className="font-semibold">{item.label}</p>}
                          <div id={descriptionId} className="space-y-1 break-words text-muted-foreground">
                            {item.help && <p className="text-pretty">{item.help}</p>}
                            {item.note && <p>{item.note}</p>}
                            {disabled && parent && <p>Used only when {parent.label} is on.</p>}
                            {data?.canManage && limits && <p className="text-xs tabular-nums">{limits}</p>}
                          </div>
                        </div>
                        <div className="min-w-0 space-y-2 sm:text-right">
                          {data?.canManage
                            ? <div className="flex justify-start sm:justify-end"><SettingControl item={item} value={edits[item.key] ?? item.value} disabled={disabled || saving}
                                error={error} describedBy={error ? `${descriptionId} ${errorId}` : descriptionId} onChange={(value) => edit(item.key, value)} /></div>
                            : <p className="break-words font-semibold tabular-nums">{display(item.value, item)} {item.unit}</p>}
                          {error && <p id={errorId} role="alert" className="break-words text-destructive">{error}</p>}
                          {data?.canManage && (
                            <div className="flex min-h-5 flex-wrap items-center justify-start gap-x-2 text-xs tabular-nums text-muted-foreground sm:justify-end">
                              {changed ? (
                                <>
                                  <span className="break-words">Changed, was {display(item.value, item)}</span>
                                  <Button variant="link" className={`${controlSize} text-foreground underline px-0 text-xs`} disabled={saving} onClick={() => edit(item.key)}>Undo</Button>
                                </>
                              ) : !item.isDefault ? (
                                <>
                                  <span className="break-words">Default {display(item.default, item)}</span>
                                  <Button variant="link" className={`${controlSize} text-foreground underline px-0 text-xs`} disabled={disabled || saving} onClick={() => edit(item.key, item.default)}>Reset to default</Button>
                                </>
                              ) : null}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {dirty && (
        <div role="region" aria-label="Unsaved settings changes" className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-xl border border-border bg-card px-4 py-3 shadow-lg sm:px-5">
          <div role="status" className="text-sm">
            <p className="font-semibold">{changes.length} unsaved {changes.length === 1 ? "change" : "changes"}</p>
            {blockedReason && <p id="save-blocked" className="text-destructive">{blockedReason}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className={controlSize} disabled={saving} onClick={() => {
              setEdits({}); setServerErrors({}); heading.current?.focus({ preventScroll: true });
            }}>Discard</Button>
            <Button ref={reviewTrigger} className={controlSize} disabled={invalid || needsReload || saving}
              aria-describedby={blockedReason ? "save-blocked" : undefined}
              onClick={() => { setNotice(""); setReviewOpen(true); }}>Review changes</Button>
          </div>
        </div>
      )}

      <Dialog open={reviewOpen} onOpenChange={(open) => {
        if (open || saving) return;
        if (reason) setConfirmReason(true);
        else closeReview();
      }}>
        <DialogContent className={dialogSize} onCloseAutoFocus={(event) => {
          event.preventDefault();
          const trigger = reviewTrigger.current;
          (trigger && !trigger.disabled ? trigger : heading.current)?.focus({ preventScroll: true });
        }}>
          <DialogHeader className="pr-12 text-left">
            <DialogTitle>{saveLabel}</DialogTitle>
            <DialogDescription className="sr-only">Review changes</DialogDescription>
          </DialogHeader>
          {confirmReason ? (
            <>
              <p role="status">Leave without saving? Your change note is lost.</p>
              <DialogFooter>
                <Button variant="outline" className={controlSize} onClick={() => setConfirmReason(false)}>Stay</Button>
                <Button className={controlSize} onClick={closeReview}>Leave</Button>
              </DialogFooter>
            </>
          ) : (
            <form className="min-w-0 space-y-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
              <Table>
                <TableHeader><TableRow><TableHead>Setting</TableHead><TableHead>Now</TableHead><TableHead>New</TableHead></TableRow></TableHeader>
                <TableBody>{changes.map(({ item, value }) => (
                  <TableRow key={item.key}>
                    <TableCell className="whitespace-normal font-medium">{item.label}</TableCell>
                    <TableCell className="max-w-36 whitespace-normal break-words tabular-nums">{display(item.value, item)}</TableCell>
                    <TableCell className="max-w-36 whitespace-normal break-words tabular-nums">{display(value, item)}</TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
              <div className="space-y-2">
                <Label htmlFor="settings-reason">Why are you making this change? (3 to 300 characters, shown in the history)</Label>
                <Textarea id="settings-reason" value={reason} maxLength={300} disabled={saving} aria-describedby="settings-reason-count"
                  className="motion-reduce:transition-none" onChange={(event) => setReason(event.target.value)} />
                <p id="settings-reason-count" className="text-right text-xs tabular-nums text-muted-foreground">{reason.length} / 300</p>
              </div>
              {notice && <p role="alert" className="text-destructive">{notice}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" className={controlSize} disabled={saving} onClick={() => reason ? setConfirmReason(true) : closeReview()}>Back</Button>
                <Button type="submit" className={controlSize} disabled={reason.trim().length < 3 || saving}>{saving ? "Saving…" : saveLabel}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(leaveAction)} onOpenChange={(open) => { if (!open) setLeaveAction(null); }}>
        <DialogContent className={dialogSize} onCloseAutoFocus={(event) => {
          event.preventDefault();
          leaveTrigger.current?.focus();
        }}>
          <DialogHeader className="pr-12 text-left">
            <DialogTitle>Leave without saving?</DialogTitle>
            <DialogDescription>Your {changes.length} {changes.length === 1 ? "change is" : "changes are"} lost.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className={controlSize} onClick={() => setLeaveAction(null)}>Stay</Button>
            <Button className={controlSize} onClick={() => {
              leaving.current = true;
              setLeaveAction(null);
              leaveAction?.();
            }}>Leave</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
