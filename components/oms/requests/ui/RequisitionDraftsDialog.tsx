"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAlert } from "@/hooks/use-alert";
import { ArrowRight, CircleAlert, CircleCheck, FileText, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { discardDraft, listOwnedRequisitionDrafts, type OwnedRequisitionDraft } from "@/lib/request-flow/api";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDraftsChange: () => void;
}

const day = 86_400_000;
const dateFormatter = new Intl.DateTimeFormat("en-AE", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai",
});

function timestamp(value: string | null) {
  if (!value) return NaN;
  return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : value + "Z");
}

export function RequisitionDraftsDialog(props: Props) {
  const deletionInProgressRef = useRef(false);

  return (
    <Dialog open={props.open} onOpenChange={(open) => {
      if (!deletionInProgressRef.current) props.onOpenChange(open);
    }}>
      {props.open && <DraftList {...props} deletionInProgressRef={deletionInProgressRef} />}
    </Dialog>
  );
}

function DraftList({ onOpenChange, onDraftsChange, deletionInProgressRef }: Props & { deletionInProgressRef: React.RefObject<boolean> }) {
  const [now] = useState(Date.now);
  const [drafts, setDrafts] = useState<OwnedRequisitionDraft[]>([]);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");
  const [designation, setDesignation] = useState("all");
  const [period, setPeriod] = useState("all");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { alert, showAlert, dismissAlert } = useAlert();
  const searchInput = useRef<HTMLInputElement>(null);
  const selectAll = useRef<HTMLInputElement>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    listOwnedRequisitionDrafts().then((items) => {
      if (!active) return;
      setDrafts(items);
      setLoad("ready");
    }).catch(() => {
      if (active) setLoad("error");
    });
    return () => { active = false; };
  }, [reload]);

  const search = query.trim().toLowerCase();
  const visible = drafts.filter((draft) => {
    const updated = timestamp(draft.updatedAt);
    const expires = timestamp(draft.expiresAt);
    return [draft.code, draft.firstDesignation].some((value) => value?.toLowerCase().includes(search))
      && (designation === "all" || Boolean(draft.firstDesignation) === (designation === "assigned"))
      && (period === "all" || (period === "recent" ? updated >= now - 7 * day : expires >= now && expires <= now + 7 * day));
  }).sort((a, b) => (timestamp(a.updatedAt) - timestamp(b.updatedAt)) * (oldestFirst ? 1 : -1));

  const visibleSelected = visible.filter(({ id }) => selected.has(id)).length;
  const allVisibleSelected = visible.length > 0 && visibleSelected === visible.length;
  useEffect(() => {
    if (selectAll.current) selectAll.current.indeterminate = visibleSelected > 0 && !allVisibleSelected;
  }, [visibleSelected, allVisibleSelected]);

  useEffect(() => {
    if (confirming) cancelDelete.current?.focus();
  }, [confirming]);

  function toggle(ids: string[], checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function clearFilters() {
    setQuery("");
    setDesignation("all");
    setPeriod("all");
  }

  async function deleteSelected() {
    if (deletionInProgressRef.current || selected.size === 0) return;
    deletionInProgressRef.current = true;
    setDeleting(true);
    const removed: string[] = [];
    const failed: string[] = [];
    for (const id of selected) {
      try {
        await discardDraft(id);
        removed.push(id);
      } catch {
        failed.push(id);
      }
    }
    const removedIds = new Set(removed);
    setDrafts((items) => items.filter(({ id }) => !removedIds.has(id)));
    setSelected(new Set(failed));
    const deletedLabel = `${removed.length} ${removed.length === 1 ? "draft" : "drafts"} deleted`;
    showAlert(failed.length ? {
      tone: "error",
      title: removed.length ? deletedLabel : "Could not delete drafts",
      description: `${failed.length} ${failed.length === 1 ? "draft remains" : "drafts remain"} selected. You can retry deletion.`,
    } : { tone: "success", title: deletedLabel });
    setDeleting(false);
    setConfirming(false);
    requestAnimationFrame(() => {
      if (failed.length) deleteButton.current?.focus();
      else searchInput.current?.focus();
    });
    deletionInProgressRef.current = false;
    if (removed.length) onDraftsChange();
  }

  return (
    <DialogContent
      aria-busy={deleting}
      onOpenAutoFocus={(event) => {
        if (searchInput.current) {
          event.preventDefault();
          searchInput.current.focus({ preventScroll: true });
        }
      }}
      className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[58rem] sm:p-0 rounded-2xl focus:outline-none [&>button:last-child]:text-foreground [&>button:last-child]:opacity-100 motion-reduce:animate-none"
      onEscapeKeyDown={(event) => {
        if (deleting || confirming) event.preventDefault();
        if (confirming && !deleting) {
          setConfirming(false);
          requestAnimationFrame(() => deleteButton.current?.focus());
        }
      }}
      onInteractOutside={(event) => { if (deleting || confirming) event.preventDefault(); }}
    >
      <header className="shrink-0 border-b border-border flex items-center gap-3 bg-card px-5 py-5 pr-16 text-foreground sm:px-7 sm:pr-16">
        <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">Requisition drafts</DialogTitle>
        <DialogDescription className="sr-only">Find, resume, or delete saved requisition drafts.</DialogDescription>
      </header>

      <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] overflow-x-hidden overflow-y-auto sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)] sm:overflow-hidden">
        <aside aria-label="Draft filters" className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 border-b border-border bg-muted p-4 sm:overflow-x-hidden sm:overflow-y-auto sm:border-r-2 sm:border-b-0 sm:p-5">
          <div role="group" aria-labelledby="draft-activity-label" className="flex flex-wrap gap-1 sm:grid">
            <p id="draft-activity-label" className="w-full px-3 pb-1 text-xs font-semibold text-muted-foreground">Activity</p>
            {[
              ["all", "All drafts"],
              ["recent", "Updated in last 7 days"],
              ["expiring", "Expiring soon"],
            ].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={period === value}
                onClick={() => setPeriod(value)}
                className="min-h-11 rounded-lg px-3 text-left text-sm transition-colors hover:bg-card aria-pressed:bg-secondary-tint aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-foreground motion-reduce:transition-none">
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="draft-designation" className="text-xs font-medium">Designation</label>
            <Select value={designation} onValueChange={setDesignation}>
              <SelectTrigger id="draft-designation" className="min-h-11 min-w-0 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All designations</SelectItem>
                <SelectItem value="assigned">Has a designation</SelectItem>
                <SelectItem value="unassigned">No designation</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </aside>

        <section aria-label="Saved drafts" className="min-w-0 sm:flex sm:min-h-0 sm:flex-col">
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border p-4 sm:px-5">
            <div className="relative min-w-0">
              <Input ref={searchInput} aria-label="Search drafts" placeholder="Search code or designation" type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-11 min-w-0 w-full border-muted-foreground/65 pl-9 placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-foreground/25" />
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            </div>
            <Select value={oldestFirst ? "oldest" : "newest"} onValueChange={(value) => setOldestFirst(value === "oldest")}>
              <SelectTrigger aria-label="Sort drafts" className="min-h-11 w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-h-0 sm:overflow-y-auto">
            {load === "loading" ? <p role="status" className="p-6 text-sm text-muted-foreground">Loading drafts…</p>
              : load === "error" ? (
                <div className="space-y-3 p-6"><p role="alert">Could not load your drafts.</p>
                  <Button variant="outline" onClick={() => { setLoad("loading"); setReload(reload + 1); }}>Try again</Button>
                </div>
              ) : visible.length === 0 ? (
                <div className="space-y-3 p-6">
                  <p>{drafts.length ? "No drafts match these filters." : "You have no saved drafts."}</p>
                  {drafts.length > 0 && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
                </div>
              ) : (
                <>
                  <label className="flex min-h-11 items-center gap-3 border-b border-border bg-muted px-4 text-sm font-medium sm:px-6">
                    <input ref={selectAll} type="checkbox" className="size-4 accent-foreground" checked={allVisibleSelected} disabled={confirming || deleting} onChange={(event) => toggle(visible.map(({ id }) => id), event.target.checked)} />
                    Select all {visible.length} shown
                  </label>
                  <ul className="divide-y divide-border bg-card">
                    {visible.map((draft) => {
                      const updated = timestamp(draft.updatedAt);
                      const expires = timestamp(draft.expiresAt);
                      return (
                        <li key={draft.id} className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors motion-reduce:transition-none sm:px-6 ${selected.has(draft.id) ? "bg-secondary-tint" : "hover:bg-muted"}`}>
                          <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                            <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={selected.has(draft.id)} disabled={confirming || deleting} onChange={(event) => toggle([draft.id], event.target.checked)} aria-label={`Select ${draft.code}`} />
                            <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground sm:grid">
                              <FileText className="size-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block break-words text-sm font-semibold">{draft.firstDesignation || draft.code}</span>
                              <span className="block break-words text-xs text-muted-foreground">{draft.firstDesignation ? `${draft.code} · ` : ""}{Number.isFinite(updated) && `Updated ${dateFormatter.format(updated)}`}</span>
                              {expires >= now && expires <= now + 7 * day && (
                                <Badge className="mt-1 max-w-full whitespace-normal border-warning/40 bg-warning/15 text-foreground">
                                  Expires {dateFormatter.format(expires)}
                                </Badge>
                              )}
                            </span>
                          </label>
                          {!confirming && !deleting && (
                            <Button asChild variant="ghost" className="group min-h-11 shrink-0 motion-safe:active:scale-[0.98]">
                              <Link href={`/app/requests/${encodeURIComponent(draft.id)}/edit`} prefetch={false} onClick={() => onOpenChange(false)} data-testid="continue-draft-btn">
                                Continue draft <ArrowRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
          </div>
        </section>
      </div>

      <footer className="shrink-0 border-t-2 border-border bg-muted px-4 py-3 sm:px-6">
        {alert && (
          <Alert role={alert.tone === "error" ? "alert" : "status"}
            className={`mb-3 pr-14 ${alert.tone === "error" ? "border-danger/40 bg-danger/10" : "border-success/40 bg-success/10"}`}>
            {alert.tone === "error"
              ? <CircleAlert className="text-danger" aria-hidden="true" />
              : <CircleCheck className="text-success" aria-hidden="true" />}
            <AlertTitle>{alert.title}</AlertTitle>
            {alert.description && <AlertDescription>{alert.description}</AlertDescription>}
            <Button variant="ghost" size="icon" className="absolute top-2 right-2" aria-label="Dismiss message" onClick={dismissAlert}>
              <X aria-hidden="true" />
            </Button>
          </Alert>
        )}
        {confirming ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">Permanently delete {selected.size} {selected.size === 1 ? "draft" : "drafts"}?</p>
            <div className="flex flex-wrap gap-2">
              <Button ref={cancelDelete} variant="outline" disabled={deleting} onClick={() => {
                setConfirming(false);
                requestAnimationFrame(() => deleteButton.current?.focus());
              }}>Cancel</Button>
              <Button variant="destructive" disabled={deleting} onClick={() => void deleteSelected()}>{deleting ? "Deleting…" : "Confirm deletion"}</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {selected.size ? `${selected.size} selected${selected.size > visibleSelected ? ` · ${selected.size - visibleSelected} hidden by filters` : ""}` : `${visible.length} of ${drafts.length} drafts`}
            </p>
            {selected.size > 0 && <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => setSelected(new Set())}>Clear selection</Button>
              <Button ref={deleteButton} variant="destructive" disabled={!selected.size} onClick={() => { dismissAlert(); setConfirming(true); }}>
                <Trash2 aria-hidden="true" /> Delete selected
              </Button>
            </div>}
          </div>
        )}
      </footer>
    </DialogContent>
  );
}
