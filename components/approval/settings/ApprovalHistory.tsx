"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { compareApprovalVersions, getApprovalVersions } from "@/lib/approval-config/api";
import { RouteRail } from "./RouteRail";
import { approvalError, ChangeList, wideDialog } from "./ReviewApprovalDraft";
import { Choice, controlSize } from "./RouteEditorControls";

const published = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function ApprovalHistory({ processId, liveVersion, canManage, hasDraft, onView, onRestore, comparison, onCompare }: {
  processId: string; liveVersion?: number; canManage: boolean; hasDraft: boolean;
  onView: (version: number) => void; onRestore: (version: number) => Promise<boolean>;
  comparison?: { from: number; to: number | "draft" }; onCompare: (value?: { from: number; to: number | "draft" }) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [restore, setRestore] = useState<number>();
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState("");
  const versions = useQuery({
    queryKey: ["approval-config", "versions", processId],
    queryFn: () => getApprovalVersions(processId),
    retry: false,
  });
  const different = Boolean(comparison && comparison.from !== comparison.to);
  const changes = useQuery({
    queryKey: ["approval-config", "compare", processId, comparison?.from, comparison?.to],
    queryFn: () => compareApprovalVersions(processId, comparison!.from, comparison!.to),
    enabled: different,
    staleTime: comparison?.to === "draft" ? 0 : Infinity,
    retry: false,
  });
  const options = (versions.data ?? []).map(({ versionNo }) => ({ value: String(versionNo), label: `Version ${versionNo}` }));
  return <section aria-label="History" className="min-w-0 space-y-4">
    {versions.isPending && <p role="status" className="text-sm">Loading history…</p>}
    {versions.isError && <div role="alert" className="text-sm">
      {approvalError(versions.error)?.message || "Could not load history."}
      <Button variant="link" className={controlSize} onClick={() => void versions.refetch()}>Retry</Button>
    </div>}
    {versions.data && (versions.data.length === 0 ? <p className="text-sm text-muted-foreground">No published versions.</p> :
      <div className="overflow-hidden rounded-xl border border-border">
        <Table className="min-w-3xl">
          <TableHeader><TableRow>{["Version", "Published", "By", "Note", "Steps", "Actions"].map((label) =>
            <TableHead key={label} scope="col" className="normal-case tracking-normal">{label}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{versions.data.map((version) => <TableRow key={version.versionNo}>
            <TableCell className="font-semibold tabular-nums">Version {version.versionNo}</TableCell>
            <TableCell>{version.publishedAt && <time dateTime={version.publishedAt}>{published.format(new Date(version.publishedAt))}</time>}</TableCell>
            <TableCell>{version.publishedBy?.displayName}</TableCell>
            <TableCell className="max-w-64 whitespace-normal break-words">{version.changeNote}</TableCell>
            <TableCell className="min-w-48"><RouteRail compact pills={version.routePills} /></TableCell>
            <TableCell><div className="flex flex-wrap gap-x-2">
              <Button variant="link" className={`${controlSize} px-0`} onClick={() => onView(version.versionNo)}>View</Button>
              {liveVersion != null && <Button variant="link" className={`${controlSize} px-0`}
                onClick={(event) => { trigger.current = event.currentTarget; onCompare({ from: version.versionNo, to: liveVersion }); }}>Compare with live</Button>}
              {canManage && <Button variant="link" className={`${controlSize} px-0`} onClick={(event) => {
                trigger.current = event.currentTarget;
                setRestoreError(""); setRestore(version.versionNo);
              }}>Restore into a draft</Button>}
            </div></TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </div>)}
    {comparison && <Dialog open onOpenChange={(open) => { if (!open) onCompare(); }}>
      <DialogContent className={wideDialog} onCloseAutoFocus={(event) => {
        if (trigger.current?.isConnected) { event.preventDefault(); trigger.current.focus(); }
      }}>
        <DialogHeader><DialogTitle>Compare versions</DialogTitle><DialogDescription className="sr-only">Choose the versions to compare.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice label="From version" value={String(comparison.from)} options={options}
            onChange={(value) => onCompare({ ...comparison, from: Number(value) })} />
          <Choice label="To version" value={String(comparison.to)} options={hasDraft ? [...options, { value: "draft", label: "Draft" }] : options}
            onChange={(value) => onCompare({ ...comparison, to: value === "draft" ? value : Number(value) })} />
        </div>
        {!different ? <p className="text-sm text-muted-foreground">No changes.</p> : changes.isPending ? <p role="status">Loading changes…</p> : null}
        {changes.isError && <p role="alert">{approvalError(changes.error)?.message || "Could not compare versions."} <Button variant="link" className={controlSize} onClick={() => void changes.refetch()}>Retry</Button></p>}
        {different && changes.data && <ChangeList changes={changes.data} />}
      </DialogContent>
    </Dialog>}
    {restore != null && <Dialog open onOpenChange={(open) => { if (!open && !restoring) setRestore(undefined); }}>
      <DialogContent className={wideDialog} onCloseAutoFocus={(event) => {
        if (trigger.current?.isConnected) { event.preventDefault(); trigger.current.focus(); }
      }}>
        <DialogHeader><DialogTitle>{hasDraft ? `Replace your draft with version ${restore}?` : `Start a draft from version ${restore}?`}</DialogTitle>
          <DialogDescription className="sr-only">Restore into a draft</DialogDescription></DialogHeader>
        {restoreError && <p role="alert" className="text-sm text-destructive">{restoreError}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={restoring} className={controlSize} onClick={() => setRestore(undefined)}>Cancel</Button>
          <Button disabled={restoring} className={controlSize} onClick={async () => {
            setRestoring(true);
            try { if (await onRestore(restore)) setRestore(undefined); else setRestoreError("Could not restore the version."); }
            finally { setRestoring(false); }
          }}>Restore into a draft</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </section>;
}
