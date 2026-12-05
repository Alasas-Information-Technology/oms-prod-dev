"use client";

import { useConfirm } from "@/hooks/use-confirm";
import { useState } from "react";
import { isAxiosError } from "axios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Changes, Issue, Preview } from "@/lib/approval-config/types";
import { controlSize } from "./RouteEditorControls";

const groups = [{ area: "ROUTE", name: "Route" }, { area: "RULES", name: "Rules" }, { area: "USED_FOR", name: "Used for" }];
const kinds = { ADDED: "Added", CHANGED: "Changed", REMOVED: "Removed", MOVED: "Moved" };
export const wideDialog = "max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[760px] [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none";
export const draftConflict = "This draft was changed in another tab or by another administrator. Reload to see the latest.";
export function approvalError(error: unknown) {
  return isAxiosError<{ code?: string; message?: string; details?: { errors?: Issue[]; liveVersionNo?: number } }>(error)
    ? { status: error.response?.status, ...error.response?.data } : undefined;
}

export function ChangeList({ changes }: { changes: Changes }) {
  if (!changes.items.length) return <p className="text-sm text-muted-foreground">No changes.</p>;
  return <div className="space-y-4">
    {groups.map(({ area, name }) => {
      const items = changes.items.filter((item) => item.area === area);
      return items.length ? <section key={area} className="space-y-1.5">
        <h4 className="text-sm font-semibold">{name}</h4>
        <ul className="divide-y divide-border">
          {items.map((item, index) => <li key={index} className="flex flex-wrap items-baseline gap-2 py-2 text-sm">
            <Badge variant="outline" className={item.kind === "REMOVED" ? "border-destructive text-destructive" : undefined}>{kinds[item.kind]}</Badge>
            <span className="min-w-0 break-words">{item.sentence}</span>
          </li>)}
        </ul>
      </section> : null;
    })}
  </div>;
}

export function ReviewApprovalDraft({ changes, issues, tested, liveVersion, basedOn, retry, loading, onPublish, onClose,
  onIssue, onReload, onReviewLive, onStartNew, onFocusReturn }: {
  changes?: Changes; issues: Issue[]; tested?: Preview; liveVersion?: number; basedOn: number | null; retry?: () => void;
  loading: boolean; onPublish: (note: string) => Promise<void>; onClose: () => void;
  onIssue: (stepKey: string) => void; onReload: () => Promise<boolean>;
  onReviewLive: (version: number) => Promise<boolean>; onStartNew: (version: number) => Promise<boolean>;
  onFocusReturn: () => void;
}) {
  const confirm = useConfirm();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ReturnType<typeof approvalError>>();
  const reported = failure?.status === 422 && failure.code === "DRAFT_INVALID" ? failure.details?.errors ?? issues : issues;
  const version = changes?.impact.newVersionNo;
  const liveConflict = failure?.status === 409 && failure.code === "LIVE_CHANGED" ? failure.details?.liveVersionNo : undefined;
  const draftChanged = failure?.status === 409 && failure.code === "DRAFT_CHANGED";
  const noChanges = failure?.status === 422 && failure.code === "NO_CHANGES";
  function discardNote(action: () => void, anchor?: HTMLElement | null) {
    if (busy) return;
    if (!note.trim()) action();
    else confirm({ title: "Discard the change note?", description: "The note you entered will be lost.", confirmLabel: "Discard", variant: "destructive" }, action)(anchor);
  }
  async function recover(action: () => Promise<boolean>) {
    setBusy(true);
    try { if (await action()) onClose(); }
    finally { setBusy(false); }
  }
  const title = version == null ? "Review and publish" : `Publish version ${version}`;
  return <Dialog open onOpenChange={(open) => { if (!open) discardNote(onClose); }}>
    <DialogContent className={`${wideDialog} max-sm:!inset-0 max-sm:!h-dvh max-sm:!w-full max-sm:!max-h-none max-sm:!max-w-none max-sm:!translate-x-0 max-sm:!translate-y-0 max-sm:rounded-none content-start`}
      onCloseAutoFocus={(event) => { event.preventDefault(); onFocusReturn(); }}>
      <DialogHeader className="pr-12 text-left">
        <DialogTitle>{title}</DialogTitle><DialogDescription className="sr-only">Review and publish</DialogDescription>
      </DialogHeader>
      <form className="min-w-0 space-y-5" onSubmit={async (event) => {
        event.preventDefault();
        if (busy || version == null || reported.length || note.trim().length < 3 || draftChanged || liveConflict != null || !changes?.items.length) return;
        setBusy(true);
        setFailure(undefined);
        try { await onPublish(note.trim()); onClose(); }
        catch (error) { setFailure(approvalError(error) ?? { status: undefined, message: error instanceof Error ? error.message : "Could not publish the draft." }); }
        finally { setBusy(false); }
      }}>
        {reported.length > 0 && <section className="space-y-2 rounded-lg border border-destructive/40 p-3" aria-label="Problems to fix first">
          <h3 className="font-semibold">Problems to fix first</h3>
          <ul>{reported.map((issue, index) => <li key={index} className="text-sm">
            {issue.stepKey ? <Button type="button" variant="link" className={`${controlSize} h-auto whitespace-normal px-0 text-left`}
              onClick={(event) => discardNote(() => onIssue(issue.stepKey!), event.currentTarget)}>{issue.message}</Button> : issue.message}
          </li>)}</ul>
        </section>}
        {failure && !draftChanged && liveConflict == null && <p role="alert" className="text-sm text-destructive">
          {noChanges && liveVersion != null ? `Nothing to publish: the draft is the same as version ${liveVersion}.` : failure.message}
        </p>}
        {draftChanged && <section role="alert" className="space-y-2 text-sm">
          <p>{draftConflict}</p><Button type="button" variant="outline" className={controlSize} disabled={busy} onClick={() => void recover(onReload)}>Reload draft</Button>
        </section>}
        {liveConflict != null && <section role="alert" className="space-y-2 text-sm">
          <p>Version {liveConflict} was published by someone else while you were editing. {basedOn != null && `Your draft was based on version ${basedOn}.`}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className={controlSize} disabled={busy} onClick={() => void recover(() => onReviewLive(liveConflict))}>Review their changes</Button>
            <Button type="button" className={controlSize} disabled={busy} onClick={confirm({
              title: `Replace your draft with version ${liveConflict}?`,
              description: "Your current draft changes will be lost.",
              confirmLabel: "Replace draft",
              variant: "destructive",
            }, () => recover(() => onStartNew(liveConflict)))}>Start a new draft from version {liveConflict}</Button>
          </div>
        </section>}
        <section className="space-y-2">
          <h3 className="font-semibold">What changes</h3>
          {changes ? <ChangeList changes={changes} /> : loading ? <p role="status" className="text-sm">Loading changes…</p>
            : <p role="alert" className="text-sm">Could not load draft changes. {retry && <Button type="button" variant="link" className={controlSize} onClick={retry}>Retry changes</Button>}</p>}
        </section>
        {changes && <section className="space-y-2 text-sm">
          <h3 className="font-semibold">Who this affects</h3>
          <p>Requests submitted after you publish use version {version}.</p>
          {changes.impact.running.filter(({ count }) => count > 0).map(({ count, versionNo }) =>
            <p key={versionNo}>{count === 1 ? "The request in approval now keeps" : `The ${count} requests in approval now keep`} version {versionNo} and {count === 1 ? "finishes" : "finish"} on it.</p>)}
        </section>}
        <div className="flex flex-wrap items-center gap-2 border-y border-border py-3 text-sm">
          {tested ? <><Badge variant="outline">Tested</Badge><span>{tested.summary}</span></> : <span>You haven&apos;t tested this draft.</span>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="approval-publish-note">Why are you making this change? (3 to 300 characters, shown in the history)</Label>
          <Textarea id="approval-publish-note" value={note} maxLength={300} disabled={busy} aria-describedby="approval-publish-count"
            onChange={(event) => setNote(event.target.value)} className="min-h-24 motion-reduce:transition-none" />
          <p id="approval-publish-count" className="text-right text-xs text-muted-foreground tabular-nums">{note.length} / 300</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" className={controlSize} disabled={busy} onClick={(event) => discardNote(onClose, event.currentTarget)}>Back to the draft</Button>
          <Button type="submit" className={controlSize} disabled={busy || version == null || !changes?.items.length
            || reported.length > 0 || note.trim().length < 3 || draftChanged || liveConflict != null || noChanges}>{title}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
