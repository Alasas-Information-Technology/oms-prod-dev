"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAlert } from "@/hooks/use-alert";
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  FileText,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  discardDraft,
  listOwnedRequisitionDrafts,
  type OwnedRequisitionDraft,
} from "@/lib/request-flow/api";
import SidebarInsetLoader from "@/components/ui/sidebarinsetloader";
import AiOrb from "@/components/ui/ai-orb";
import Loader from "@/components/ui/loader";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDraftsChange: () => void;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1_000;
const dateFormatter = new Intl.DateTimeFormat("en-AE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Dubai",
});

function parseTimestamp(value: string | null) {
  if (!value) return NaN;
  // SQL timestamps without an offset represent UTC.
  return Date.parse(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : value + "Z",
  );
}

function isExpiringSoon(expiresAt: number, referenceTime: number) {
  return expiresAt >= referenceTime && expiresAt <= referenceTime + ONE_WEEK_MS;
}

export function RequisitionDraftsDialog(props: Props) {
  const deletionInProgressRef = useRef(false);

  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => {
        if (!deletionInProgressRef.current) props.onOpenChange(open);
      }}
    >
      {/* Remount to reset filters and selection each time the dialog opens. */}
      {props.open && (
        <DraftList {...props} deletionInProgressRef={deletionInProgressRef} />
      )}
    </Dialog>
  );
}

function DraftList({
  onOpenChange,
  onDraftsChange,
  deletionInProgressRef,
}: Props & { deletionInProgressRef: React.RefObject<boolean> }) {
  const [openedAt] = useState(Date.now);
  const [drafts, setDrafts] = useState<OwnedRequisitionDraft[]>([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadCount, setReloadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [selectedDraftIds, setSelectedDraftIds] = useState<Set<string>>(
    new Set(),
  );
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { alert, showAlert, dismissAlert } = useAlert();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const cancelDeleteButtonRef = useRef<HTMLButtonElement>(null);
  const deleteSelectedButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let isCurrentRequest = true;
    listOwnedRequisitionDrafts()
      .then((loadedDrafts) => {
        if (!isCurrentRequest) return;
        setDrafts(loadedDrafts);
        setLoadStatus("ready");
      })
      .catch(() => {
        if (isCurrentRequest) setLoadStatus("error");
      });
    return () => {
      isCurrentRequest = false;
    };
  }, [reloadCount]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleDrafts = drafts
    .filter((draft) => {
      const matchesSearch = [draft.code, draft.firstDesignation].some((value) =>
        value?.toLowerCase().includes(normalizedQuery),
      );
      if (!matchesSearch) return false;

      const hasDesignation = Boolean(draft.firstDesignation);
      if (
        designationFilter !== "all" &&
        hasDesignation !== (designationFilter === "assigned")
      ) {
        return false;
      }

      if (activityFilter === "all") return true;
      if (activityFilter === "recent") {
        return parseTimestamp(draft.updatedAt) >= openedAt - ONE_WEEK_MS;
      }
      return isExpiringSoon(parseTimestamp(draft.expiresAt), openedAt);
    })
    .sort((firstDraft, secondDraft) => {
      const difference =
        parseTimestamp(firstDraft.updatedAt) -
        parseTimestamp(secondDraft.updatedAt);
      return oldestFirst ? difference : -difference;
    });

  const visibleSelectedCount = visibleDrafts.filter(({ id }) =>
    selectedDraftIds.has(id),
  ).length;
  const allVisibleSelected =
    visibleDrafts.length > 0 && visibleSelectedCount === visibleDrafts.length;
  const hiddenSelectedCount = selectedDraftIds.size - visibleSelectedCount;
  let selectionSummary = `${visibleDrafts.length} of ${drafts.length} drafts`;
  if (selectedDraftIds.size > 0) {
    selectionSummary = `${selectedDraftIds.size} selected`;
    if (hiddenSelectedCount > 0) {
      selectionSummary += ` · ${hiddenSelectedCount} hidden by filters`;
    }
  }

  useEffect(() => {
    if (selectAllRef.current)
      selectAllRef.current.indeterminate =
        visibleSelectedCount > 0 && !allVisibleSelected;
  }, [visibleSelectedCount, allVisibleSelected]);

  useEffect(() => {
    if (isConfirmingDelete) cancelDeleteButtonRef.current?.focus();
  }, [isConfirmingDelete]);

  function updateSelection(draftIds: string[], checked: boolean) {
    setSelectedDraftIds((previousSelectedIds) => {
      const nextSelectedIds = new Set(previousSelectedIds);
      for (const id of draftIds) {
        if (checked) nextSelectedIds.add(id);
        else nextSelectedIds.delete(id);
      }
      return nextSelectedIds;
    });
  }

  function clearFilters() {
    setSearchQuery("");
    setDesignationFilter("all");
    setActivityFilter("all");
  }

  function cancelDeleteConfirmation() {
    setIsConfirmingDelete(false);
    requestAnimationFrame(() => deleteSelectedButtonRef.current?.focus());
  }

  async function deleteSelected() {
    if (deletionInProgressRef.current || selectedDraftIds.size === 0) return;
    deletionInProgressRef.current = true;
    setIsDeleting(true);
    const deletedDraftIds = new Set<string>();
    const failedDraftIds = new Set<string>();

    for (const draftId of selectedDraftIds) {
      try {
        await discardDraft(draftId);
        deletedDraftIds.add(draftId);
      } catch {
        failedDraftIds.add(draftId);
      }
    }

    setDrafts((currentDrafts) =>
      currentDrafts.filter(({ id }) => !deletedDraftIds.has(id)),
    );
    setSelectedDraftIds(failedDraftIds);

    const deletedLabel = `${deletedDraftIds.size} ${deletedDraftIds.size === 1 ? "draft" : "drafts"} deleted`;
    if (failedDraftIds.size > 0) {
      showAlert({
        tone: "error",
        title:
          deletedDraftIds.size > 0 ? deletedLabel : "Could not delete drafts",
        description: `${failedDraftIds.size} ${failedDraftIds.size === 1 ? "draft remains" : "drafts remain"} selected. You can retry deletion.`,
      });
    } else {
      showAlert({ tone: "success", title: deletedLabel });
    }

    setIsDeleting(false);
    setIsConfirmingDelete(false);
    requestAnimationFrame(() => {
      if (failedDraftIds.size > 0) deleteSelectedButtonRef.current?.focus();
      else searchInputRef.current?.focus();
    });
    deletionInProgressRef.current = false;
    if (deletedDraftIds.size > 0) onDraftsChange();
  }

  function renderDraftList() {
    if (loadStatus === "loading") {
      return (
        <div className="flex h-140 flex-1 items-center justify-center">
          <Loader variant="morph" size={24} label="Loading drafts…" />
        </div>
      );
    }
    if (loadStatus === "error") {
      return (
        <div className="space-y-3 p-6">
          <p role="alert">Could not load your drafts.</p>
          <Button
            variant="outline"
            onClick={() => {
              setLoadStatus("loading");
              setReloadCount(reloadCount + 1);
            }}
          >
            Try again
          </Button>
        </div>
      );
    }
    if (visibleDrafts.length === 0) {
      return (
        <div className="space-y-3 p-6">
          <p>
            {drafts.length
              ? "No drafts match these filters."
              : "You have no saved drafts."}
          </p>
          {drafts.length > 0 && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      );
    }
    return (
      <>
        <label className="flex min-h-11 items-center gap-3 border-b border-border bg-muted px-4 text-sm font-medium sm:px-6">
          <input
            ref={selectAllRef}
            type="checkbox"
            className="size-4 accent-foreground"
            checked={allVisibleSelected}
            disabled={isConfirmingDelete || isDeleting}
            onChange={(event) =>
              updateSelection(
                visibleDrafts.map(({ id }) => id),
                event.target.checked,
              )
            }
          />
          Select all {visibleDrafts.length} shown
        </label>
        <ul className="divide-y divide-border bg-card">
          {visibleDrafts.map((draft) => {
            const updatedAt = parseTimestamp(draft.updatedAt);
            const expiresAt = parseTimestamp(draft.expiresAt);
            return (
              <li
                key={draft.id}
                className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors motion-reduce:transition-none sm:px-6 ${selectedDraftIds.has(draft.id) ? "bg-secondary-tint" : "hover:bg-muted"}`}
              >
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-foreground"
                    checked={selectedDraftIds.has(draft.id)}
                    disabled={isConfirmingDelete || isDeleting}
                    onChange={(event) =>
                      updateSelection([draft.id], event.target.checked)
                    }
                    aria-label={`Select ${draft.code}`}
                  />
                  <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground sm:grid">
                    <FileText className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-semibold">
                      {draft.firstDesignation || draft.code}
                    </span>
                    <span className="block break-words text-xs text-muted-foreground">
                      {draft.firstDesignation ? `${draft.code} · ` : ""}
                      {Number.isFinite(updatedAt) &&
                        `Updated ${dateFormatter.format(updatedAt)}`}
                    </span>
                    {isExpiringSoon(expiresAt, openedAt) && (
                      <Badge className="mt-1 max-w-full whitespace-normal border-warning/40 bg-warning/15 text-foreground">
                        Expires {dateFormatter.format(expiresAt)}
                      </Badge>
                    )}
                  </span>
                </label>
                {!isConfirmingDelete && !isDeleting && (
                  <Button
                    asChild
                    variant="ghost"
                    className="group min-h-11 shrink-0 motion-safe:active:scale-[0.98]"
                  >
                    <Link
                      href={`/app/requests/${encodeURIComponent(draft.id)}/edit`}
                      prefetch={false}
                      onClick={() => onOpenChange(false)}
                      data-testid="continue-draft-btn"
                    >
                      Continue draft{" "}
                      <ArrowRight
                        className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  return (
    <DialogContent
      aria-busy={isDeleting}
      onOpenAutoFocus={(event) => {
        if (searchInputRef.current) {
          event.preventDefault();
          searchInputRef.current.focus({ preventScroll: true });
        }
      }}
      className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[58rem] sm:p-0 rounded-2xl focus:outline-none [&>button:last-child]:text-foreground [&>button:last-child]:opacity-100 motion-reduce:animate-none"
      onEscapeKeyDown={(event) => {
        if (isDeleting || isConfirmingDelete) event.preventDefault();
        if (isConfirmingDelete && !isDeleting) {
          cancelDeleteConfirmation();
        }
      }}
      onInteractOutside={(event) => {
        if (isDeleting || isConfirmingDelete) event.preventDefault();
      }}
    >
      <header className="shrink-0 border-b border-border flex items-center gap-3 bg-card px-5 py-5 pr-16 text-foreground sm:px-7 sm:pr-16">
        <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
          Requisition drafts
        </DialogTitle>
        <DialogDescription className="sr-only">
          Find, resume, or delete saved requisition drafts.
        </DialogDescription>
      </header>

      <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] overflow-x-hidden overflow-y-auto sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)] sm:overflow-hidden">
        <aside
          aria-label="Draft filters"
          className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 border-b border-border bg-muted p-4 sm:overflow-x-hidden sm:overflow-y-auto sm:border-r-2 sm:border-b-0 sm:p-5"
        >
          <div
            role="group"
            aria-labelledby="draft-activity-label"
            className="flex flex-wrap gap-1 sm:grid"
          >
            <p
              id="draft-activity-label"
              className="w-full px-3 pb-1 text-xs font-semibold text-muted-foreground"
            >
              Activity
            </p>
            {[
              ["all", "All drafts"],
              ["recent", "Updated in last 7 days"],
              ["expiring", "Expiring soon"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={activityFilter === value}
                onClick={() => setActivityFilter(value)}
                className="min-h-11 rounded-lg px-3 text-left text-sm transition-colors hover:bg-card aria-pressed:bg-secondary-tint aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-foreground motion-reduce:transition-none"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="draft-designation" className="text-xs font-medium">
              Designation
            </label>
            <Select
              value={designationFilter}
              onValueChange={setDesignationFilter}
            >
              <SelectTrigger
                id="draft-designation"
                className="min-h-11 min-w-0 w-full"
              >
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

        <section
          aria-label="Saved drafts"
          className="min-w-0 sm:flex sm:min-h-0 sm:flex-col"
        >
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border p-4 sm:px-5">
            <div className="relative min-w-0">
              <Input
                ref={searchInputRef}
                aria-label="Search drafts"
                placeholder="Search code or designation"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="min-h-11 min-w-0 w-full border-muted-foreground/65 pl-9 placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-foreground/25"
              />
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <Select
              value={oldestFirst ? "oldest" : "newest"}
              onValueChange={(value) => setOldestFirst(value === "oldest")}
            >
              <SelectTrigger
                aria-label="Sort drafts"
                className="min-h-11 w-auto"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-h-0 sm:overflow-y-auto">{renderDraftList()}</div>
        </section>
      </div>

      <footer className="shrink-0 border-t-2 border-border bg-muted px-4 py-3 sm:px-6">
        {alert && (
          <Alert
            role={alert.tone === "error" ? "alert" : "status"}
            className={`mb-3 pr-14 ${alert.tone === "error" ? "border-danger/40 bg-danger/10" : "border-success/40 bg-success/10"}`}
          >
            {alert.tone === "error" ? (
              <CircleAlert className="text-danger" aria-hidden="true" />
            ) : (
              <CircleCheck className="text-success" aria-hidden="true" />
            )}
            <AlertTitle>{alert.title}</AlertTitle>
            {alert.description && (
              <AlertDescription>{alert.description}</AlertDescription>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2"
              aria-label="Dismiss message"
              onClick={dismissAlert}
            >
              <X aria-hidden="true" />
            </Button>
          </Alert>
        )}
        {isConfirmingDelete ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              Permanently delete {selectedDraftIds.size}{" "}
              {selectedDraftIds.size === 1 ? "draft" : "drafts"}?
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                ref={cancelDeleteButtonRef}
                variant="outline"
                disabled={isDeleting}
                onClick={cancelDeleteConfirmation}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={isDeleting}
                onClick={() => void deleteSelected()}
              >
                {isDeleting ? "Deleting…" : "Confirm deletion"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {selectionSummary}
            </p>
            {selectedDraftIds.size > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setSelectedDraftIds(new Set())}
                >
                  Clear selection
                </Button>
                <Button
                  ref={deleteSelectedButtonRef}
                  variant="destructive"
                  disabled={!selectedDraftIds.size}
                  onClick={() => {
                    dismissAlert();
                    setIsConfirmingDelete(true);
                  }}
                >
                  <Trash2 aria-hidden="true" /> Delete selected
                </Button>
              </div>
            )}
          </div>
        )}
      </footer>
    </DialogContent>
  );
}
