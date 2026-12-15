"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ExtendDeadlinesDialog } from "@/components/sourcing/ExtendDeadlinesDialog";
import { NewBatchDialog } from "@/components/sourcing/NewBatchDialog";
import { CloseCollectionDialog } from "@/components/sourcing/CloseCollectionDialog";
import { RankedCandidatesTab } from "@/components/selection/RankedCandidatesTab";
import { createInvitations, getCase, getCaseEvents } from "@/lib/sourcing/api";
import type { SourcingCaseDetail } from "@/lib/sourcing/types";
import { formatSourcingDateTime } from "@/lib/sourcing/date-utils";
import { readApiError } from "@/lib/request-flow/api";
import { getRequestSourcing, getRequestVendors, requestSourcingKey, requestVendorsKey, singleVendorReasonValid, type RequestSourcingLine } from "@/lib/request-flow/vendors";

export function useRequestSourcing(id: string, enabled = true) {
  return useQuery({
    queryKey: requestSourcingKey(id),
    queryFn: ({ signal }) => getRequestSourcing(id, signal),
    enabled: enabled && !!id,
    retry: false,
  });
}

function AddVendors({ id, detail, onClose, onSuccess }: { id: string; detail: SourcingCaseDetail; onClose: () => void; onSuccess: () => void }) {
  const { settings } = detail;
  const [search, setSearch] = useState("");
  const [vendorIds, setVendorIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [windowDays, setWindowDays] = useState(settings.windowDefaultDays);
  const [cvLimit, setCvLimit] = useState(settings.cvLimitDefault);
  const [message, setMessage] = useState("");
  const read = useQuery({
    queryKey: requestVendorsKey(id),
    queryFn: ({ signal }) => getRequestVendors(id, signal),
    retry: false,
  });
  const invited = new Set(detail.board.map(row => row.vendor.vendorId.toLowerCase()));
  const eligible = read.data?.available.filter(vendor => vendor.eligible && !invited.has(vendor.vendorId.toLowerCase())) ?? [];
  const matches = eligible.filter(vendor => `${vendor.name} ${vendor.code}`.toLowerCase().includes(search.trim().toLowerCase()));
  const canSend = !!vendorIds.length && singleVendorReasonValid({ vendorIds, singleSourceReason: reason });
  const add = useMutation({
    mutationFn: () => createInvitations(detail.case.caseId, {
      vendorIds, windowDays, cvLimit, message: message.trim() || null,
      singleSourceReason: vendorIds.length === 1 ? reason.trim() : null,
    }),
    onSuccess: () => { onSuccess(); onClose(); },
  });
  return <Dialog open onOpenChange={value => { if (!value && !add.isPending) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Add vendors</DialogTitle><DialogDescription>Choose eligible vendors from this request’s department group.</DialogDescription></DialogHeader>
      <form className="space-y-3" onSubmit={event => { event.preventDefault(); if (canSend && !add.isPending) add.mutate(); }}>
        {add.isError && <p role="alert" className="text-sm text-destructive">{readApiError(add.error).message || "Couldn’t send invitations."}</p>}
        <label className="block text-sm font-medium">Search vendors<Input className="mt-1 min-h-11" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <fieldset disabled={add.isPending} className="max-h-48 space-y-1 overflow-y-auto">
          <legend className="sr-only">Available vendors</legend>
          {read.isPending && <p role="status">Loading available vendors…</p>}
          {read.isError && <p role="alert">Couldn’t load available vendors.</p>}
          {read.isSuccess && !matches.length && <p className="text-sm text-muted-foreground">No eligible vendors match.</p>}
          {matches.map(vendor => <label key={vendor.vendorId} className="flex min-h-11 items-center gap-3 rounded-md border px-2 text-sm">
            <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={vendorIds.includes(vendor.vendorId)}
              disabled={!vendorIds.includes(vendor.vendorId) && vendorIds.length >= settings.maxVendorsPerCase}
              onChange={event => setVendorIds(event.target.checked ? [...vendorIds, vendor.vendorId] : vendorIds.filter(value => value !== vendor.vendorId))} />
            <span className="min-w-0 break-words"><bdi>{vendor.name}</bdi> · <bdi>{vendor.code}</bdi></span>
          </label>)}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 text-sm">Working days<Input className="min-h-11" type="number" required min={settings.windowMinDays} max={settings.windowMaxDays} value={windowDays || ""} onChange={event => setWindowDays(Number(event.target.value))} /></label>
          <label className="min-w-0 text-sm">CV limit<Input className="min-h-11" type="number" required min={1} max={settings.cvLimitMax} value={cvLimit || ""} onChange={event => setCvLimit(Number(event.target.value))} /></label>
        </div>
        {vendorIds.length === 1 && <label className="block text-sm">Why only one vendor?<Textarea required minLength={10} maxLength={300} value={reason} onChange={event => setReason(event.target.value)} /></label>}
        <label className="block text-sm">Message to vendors (optional)<Textarea value={message} onChange={event => setMessage(event.target.value)} /></label>
        <Button className="min-h-12 text-secondary dark:text-primary-foreground" disabled={add.isPending || !canSend}>{add.isPending ? "Sending…" : `Send invitations (${vendorIds.length})`}</Button>
      </form>
    </DialogContent>
  </Dialog>;
}

type Action = "extend" | "add" | "batch" | "close";

function SourcingLine({ id, line }: { id: string; line: RequestSourcingLine }) {
  const [action, setAction] = useState<Action>();
  const [activity, setActivity] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cache = useQueryClient();
  const detail = useQuery({ queryKey: ["request-sourcing-case", line.caseId], queryFn: () => getCase(line.caseId), retry: false });
  const events = useQuery({ queryKey: ["request-sourcing-activity", line.caseId], queryFn: () => getCaseEvents(line.caseId), enabled: activity, retry: false });
  const actions = [
    { key: "extend", label: "Extend deadline", allowed: line.actions.canExtend },
    { key: "add", label: "Add vendors", allowed: line.actions.canAddVendors },
    { key: "batch", label: "Ask for another batch", allowed: line.actions.canNewBatch },
    { key: "close", label: "Close collection", allowed: line.actions.canClose },
  ] as const;
  function close() { setAction(undefined); requestAnimationFrame(() => trigger.current?.focus()); }
  function refresh() {
    void cache.invalidateQueries({ queryKey: requestSourcingKey(id) });
    void cache.invalidateQueries({ queryKey: ["request-sourcing-case", line.caseId] });
    void cache.invalidateQueries({ queryKey: ["request-sourcing-activity", line.caseId] });
  }
  const board = detail.data?.board ?? [];

  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-muted/50 p-3">
      <div><p className="font-semibold">{line.stageText}</p>{line.deadlineText && <p className="text-sm text-muted-foreground">{line.deadlineText}</p>}</div>
      <div className="flex flex-wrap gap-2">
        {actions.filter(item => item.allowed).map(item => <Button key={item.key} type="button" variant="outline" className="min-h-11" disabled={item.key !== "close" && !detail.data} onClick={event => { trigger.current = event.currentTarget; setAction(item.key); }}>{item.label}</Button>)}
      </div>
      {detail.isError && actions.some(item => item.allowed && item.key !== "close") && <Button variant="outline" className="min-h-11" onClick={() => void detail.refetch()}>Retry loading case settings</Button>}
    </div>

    <section aria-label="Vendor invitations" className="space-y-2">
      <h3 className="font-semibold">Vendor invitations</h3>
      {!line.vendors.length && <p className="text-sm text-muted-foreground">No invitations yet.</p>}
      <ul className="divide-y">{line.vendors.map(vendor => <li key={vendor.invitationId} className="grid gap-2 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 break-words"><p className="font-medium"><bdi>{vendor.vendorName}</bdi></p><p className="text-muted-foreground">{vendor.replyText}</p></div>
        <div><p>Batch {vendor.batchNo}</p><p className="text-muted-foreground">{vendor.cvText}</p></div>
        {vendor.lastActivityText && <p className="text-muted-foreground">{vendor.lastActivityText}</p>}
      </li>)}</ul>
      {line.skipped.length > 0 && <div className="space-y-2 rounded-lg border p-3">
        <h4 className="text-sm font-semibold">Vendors skipped</h4>
        <ul className="space-y-2 text-sm">{line.skipped.map((vendor, i) => <li className="break-words" key={i}><bdi>{vendor.vendorName}</bdi> · {vendor.reasonText}</li>)}</ul>
      </div>}
    </section>

    {detail.data?.permissions.canViewCvs && <RankedCandidatesTab caseId={line.caseId} lineId={line.lineId} requestId={id} lineNo={line.lineNo} />}
    {detail.data?.duplicates.length ? <details className="border-t"><summary className="min-h-11 cursor-pointer py-3 font-semibold">Duplicates ({detail.data.duplicates.length})</summary>
      <ul className="space-y-2 text-sm">{detail.data.duplicates.map((duplicate, i) => <li key={i}><bdi>{duplicate.candidateRef}</bdi> · <bdi>{duplicate.duplicateOfRef}</bdi> · {duplicate.basisText}</li>)}</ul>
    </details> : null}
    <details className="border-t" onToggle={event => setActivity(event.currentTarget.open)}>
      <summary className="min-h-11 cursor-pointer py-3 font-semibold">Sourcing activity</summary>
      {events.isFetching && <p role="status">Loading activity…</p>}
      {events.isError && <p role="alert">Couldn’t load sourcing activity.</p>}
      {events.data && (events.data.items.length ? <ol className="divide-y">{events.data.items.map((event, i) => <li className="break-words py-2 text-sm" key={i}>
        <p>{event.text}</p><p className="text-muted-foreground"><bdi>{event.actor.displayName}</bdi> · {formatSourcingDateTime(event.at)}</p>
      </li>)}</ol> : <p className="text-sm text-muted-foreground">No sourcing activity yet.</p>)}
    </details>
    {action === "add" && detail.data && <AddVendors id={id} detail={detail.data} onClose={close} onSuccess={refresh} />}
    {action === "extend" && detail.data && <ExtendDeadlinesDialog caseId={line.caseId} open onOpenChange={open => { if (!open) close(); }} onSuccess={refresh} maxExtensionDays={detail.data.settings.extensionMaxDays}
      invitations={board.filter(row => row.isOpen).map(row => ({ invitationId: row.invitationId, vendorName: row.vendor.name, batchNo: row.batchNo, deadlineAt: row.deadlineAt, deadlineText: row.deadlineText }))} />}
    {action === "batch" && detail.data && <NewBatchDialog caseId={line.caseId} open onOpenChange={open => { if (!open) close(); }} onSuccess={refresh} settings={detail.data.settings}
      previouslyInvitedVendors={[...new Map(board.map(row => [row.vendor.vendorId, { vendorId: row.vendor.vendorId, name: row.vendor.name, code: row.vendor.code, currentBatchNo: row.batchNo }])).values()]} />}
    {action === "close" && <CloseCollectionDialog caseId={line.caseId} cvCount={line.cvCount} open onOpenChange={open => { if (!open) close(); }} onSuccess={refresh} />}
  </div>;
}

export function RequestSourcing({ id, lines }: { id: string; lines: RequestSourcingLine[] }) {
  const params = useSearchParams();
  const [selected, setSelected] = useState("");
  const section = useRef<HTMLElement>(null);
  const lineNo = params.get("line");
  const caseId = params.get("sourcingCase");
  const line = lines.find(item => item.caseId === selected)
    ?? lines.find(item => String(item.lineNo) === lineNo || item.caseId === caseId)
    ?? lines[0];
  useEffect(() => {
    if (window.location.hash === "#vendors") section.current?.scrollIntoView({ block: "start" });
  }, []);
  if (!line) return null;
  return <section ref={section} id="vendors" aria-labelledby="request-sourcing-title" className="order-4 min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
    <h2 id="request-sourcing-title" className="text-lg font-semibold">Vendors and CVs</h2>
    {lines.length > 1 && <label className="block text-sm font-medium">Requisition line
      <select className="mt-1 block min-h-11 w-full max-w-xl rounded-md border border-[var(--field-border)] bg-card px-2" value={line.caseId} onChange={event => setSelected(event.target.value)}>
        {lines.map(item => <option key={item.caseId} value={item.caseId}>Line {item.lineNo}: {item.designation}, {item.positions} {item.positions === 1 ? "position" : "positions"}</option>)}
      </select>
    </label>}
    <SourcingLine key={line.caseId} id={id} line={line} />
  </section>;
}

export function RequestSourcingCard({ id }: { id: string }) {
  const read = useRequestSourcing(id);
  return read.data?.lines.length ? <RequestSourcing id={id} lines={read.data.lines} /> : null;
}
