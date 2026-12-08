"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Icon as Iconify, type IconifyIcon } from "@iconify/react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAlert } from "@/hooks/use-alert";
import { toast } from "@/components/ui/sonner";
import {
  ArrowRight,
  CircleAlert,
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
      toast.success(deletedLabel);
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
      className="flex min-h-[50vh] max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0  sm:p-0 rounded-2xl focus:outline-none [&>button:last-child]:text-foreground [&>button:last-child]:opacity-100 motion-reduce:animate-none
      from-primary/90 via-primary/60 to-secondary max-w-180!
      "
      onEscapeKeyDown={(event) => {
        if (isDeleting || isConfirmingDelete) event.preventDefault();
      }}
      onInteractOutside={(event) => {
        if (isDeleting || isConfirmingDelete) event.preventDefault();
      }}
    >
      <header className="shrink-0 border-b border-border flex flex-col items-start bg-card px-4 py-3 pr-16 text-foreground  rounded-t-1">
        <div className="flex gap-2">
          <span className="flex items-center justify-center size-8.5 bg-primary/30 rounded-lg">
             <Iconify icon="solar:pen-new-square-linear" className="size-3 lg:size-4 text-secondary " />
          </span>
          <div>
            <DialogTitle className="font-semibold tracking-tight text-foreground">
              Requisition drafts
            </DialogTitle>
            <DialogDescription className="text-xs">
              Find, resume, or delete saved requisition drafts.
            </DialogDescription>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-surface">
        <div
          aria-label="Draft filters"
          className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-card px-4 pt-1 sm:px-5"
        >
          <div
            role="group"
            aria-label="Activity"
            className="flex min-w-0 items-center gap-4 overflow-x-auto scrollbar-none sm:gap-6"
          >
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
                className="relative text-xs inline-flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent px-1 pb-2.5 pt-2 sm:text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:font-semibold aria-pressed:text-foreground focus-visible:outline-2 focus-visible:outline-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:opacity-100 after:transition-transform after:duration-300 after:ease-out aria-pressed:after:scale-x-100 motion-reduce:transition-none motion-reduce:after:transition-none"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto shrink-0 pb-1.5">
            <Select
              value={designationFilter}
              onValueChange={setDesignationFilter}
            >
              <SelectTrigger
                id="draft-designation"
                aria-label="Designation"
                className="h-8 min-h-8 w-auto min-w-[10.5rem] text-sm"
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
        </div>

        <section
          aria-label="Saved drafts"
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border p-4 sm:px-5">
            <div className="min-w-0">
              <Input
                ref={searchInputRef}
                aria-label="Search drafts"
                type="search"
                inputSize="md"
                placeholder="Search code or designation"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pr-11 max-md:min-h-11 max-md:text-base [&::-webkit-search-cancel-button]:hidden"
                startIcon={<Search aria-hidden="true" />}
                endIcon={searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="-mr-3 size-11 p-0"
                  >
                    <X aria-hidden="true" />
                  </Button>
                )}
              />
            </div>
            <Select
              value={oldestFirst ? "oldest" : "newest"}
              onValueChange={(value) => setOldestFirst(value === "oldest")}
            >
              <SelectTrigger
                aria-label="Sort drafts"
                size="sm"
                className="h-[38px] w-auto max-md:min-h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{renderDraftList()}</div>
        </section>
      </div>

      <footer className="shrink-0 border-t-2 border-border bg-muted px-4 py-3 sm:px-6">
        {alert && (
          <Alert
            role="alert"
            className="mb-3 border-danger/40 bg-danger/10 pr-14"
          >
            <CircleAlert className="text-danger" aria-hidden="true" />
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
                disabled={isDeleting}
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
      </footer>
      <AlertDialog
        anchor={deleteSelectedButtonRef.current}
        tone="destructive"
        open={isConfirmingDelete}
        onOpenChange={(open) => { if (!isDeleting) setIsConfirmingDelete(open); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete selected drafts?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently delete {selectedDraftIds.size} {selectedDraftIds.size === 1 ? "draft" : "drafts"} and their contents.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" disabled={isDeleting} onClick={() => void deleteSelected()}>
              {isDeleting ? "Deleting…" : "Confirm deletion"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DialogContent>
  );
}
