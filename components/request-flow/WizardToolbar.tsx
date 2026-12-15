"use client";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  fetchRequisitionDrafts,
  type RequisitionDraftItem,
} from "@/lib/request-flow/api";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Folder,
  FolderOpen,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import AiOrb from "../ui/ai-orb";
import { Badge } from "../ui/badge";
import styles from "./ReviewAdvice.module.css";
import { Icon } from "@iconify/react";

export type SaveStatus = "IDLE" | "SAVING" | "SAVED" | "ERROR" | "CONFLICT";

export interface WizardToolbarProps {
  draftId?: string | null;
  requisitionNo?: string | null;
  currentStep: number;
  returnToReview?: boolean;
  saveStatus?: SaveStatus;
  savedAt?: string;
  onRetrySave?: () => void;
  continueDisabled?: boolean;
  continueLabel?: string;
  validationMessage?: string | null;
  onBack?: () => void;
  onContinue?: () => void;
  onDiscard?: () => void;
  /**
   * Optional custom other drafts list. If omitted, WizardToolbar
   * fetches open drafts when the switcher is first opened.
   */
  otherDrafts?: RequisitionDraftItem[];
}

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function WizardToolbar({
  draftId,
  requisitionNo,
  currentStep,
  returnToReview = false,
  saveStatus = "IDLE",
  savedAt,
  onRetrySave,
  continueDisabled = false,
  continueLabel,
  validationMessage,
  onBack,
  onContinue,
  onDiscard,
  otherDrafts: initialOtherDrafts,
}: WizardToolbarProps) {
  const router = useRouter();
  const validationId = useId();
  const showValidationMessage = Boolean(onContinue && continueDisabled && validationMessage);
  const [copied, setCopied] = useState(false);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [fetchedDrafts, setFetchedDrafts] = useState<RequisitionDraftItem[] | null>(null);
  const [draftLoadError, setDraftLoadError] = useState(false);
  const draftRequestPending = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const drafts = initialOtherDrafts ?? fetchedDrafts ?? [];
  const loadingDrafts = refreshing && fetchedDrafts === null;

  const loadDrafts = useCallback(async () => {
    if (initialOtherDrafts || draftRequestPending.current) return;
    draftRequestPending.current = true;
    setDraftLoadError(false);
    setRefreshing(true);
    try {
      setFetchedDrafts(await fetchRequisitionDrafts(15));
    } catch {
      setDraftLoadError(true);
    } finally {
      draftRequestPending.current = false;
      setRefreshing(false);
    }
  }, [initialOtherDrafts]);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  const handleCopyCode = useCallback(async () => {
    const textToCopy = requisitionNo || draftId;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }, [requisitionNo, draftId]);

  // Filter out current requisition draft from the switcher list
  const otherDraftsList = drafts.filter((d) => {
    if (draftId && d.id === draftId) return false;
    if (requisitionNo && d.code === requisitionNo) return false;
    return true;
  });

  const defaultContinueLabel = returnToReview ? "Update and return to Review" : "Continue";

  const backLabel = returnToReview ? "Cancel to Review" : "Back";
  const canGoBack = currentStep > 1 || returnToReview;

  return (
    <footer
      role="region"
      aria-label="Requisition wizard navigation"
      className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 w-full px-2 sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:px-5"
    >
      <div className="mx-auto grid w-full max-w-[1440px] gap-2 rounded-xl border border-border bg-card px-2 py-2 shadow-sm sm:px-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Requisition ID badge */}
          <Badge className="flex items-center rounded-lg border border-border bg-muted/60 pl-2.5 pr-1 text-xs">
            <span
              data-testid="requisition-code-badge"
            >
              {requisitionNo || (draftId ? `DRAFT-${draftId.slice(0, 8)}` : "DRAFT")}
            </span>
            <Button
              type="button"
              onClick={handleCopyCode}
              variant="ghost"
              size="icon-sm"
              className="size-11"
              title={copied ? "Copied!" : "Copy requisition code"}
              aria-label={copied ? "Copied code" : "Copy requisition code"}
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </Button>
          </Badge>

          {/* Quick Draft Switcher */}
          <Popover open={draftsOpen} onOpenChange={(open) => {
            setDraftsOpen(open);
            if (open && fetchedDrafts === null) void loadDrafts();
          }}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn(
                  "min-h-11 min-w-11 gap-1.5 px-2.5 text-xs font-medium border-border/90 bg-background/80 hover:bg-muted transition-colors",
                  draftsOpen && "border-primary/40 bg-primary/10 text-primary",
                )}
                aria-label="Switch requisition draft"
              >
                {draftsOpen ? (
                  <FolderOpen className="size-3.5 text-primary" />
                ) : (
                  <Folder className="size-3.5 text-muted-foreground" />
                )}
                <span className="hidden sm:inline">Switch draft</span>
                <span className="max-[360px]:hidden sm:hidden">Drafts</span>
                {otherDraftsList.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-primary/15 px-1.5 py-0.2 text-[10px] font-bold text-primary">
                    {otherDraftsList.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="start"
              className="flex max-h-[var(--radix-popover-content-available-height)] w-84 max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl border border-border bg-card p-0 shadow-2xl sm:w-96"
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-border/60 bg-muted/40 px-3.5 py-2.5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Draft Requisitions
                  </div>
                  <div className="text-xs text-foreground/80 mt-0.5">
                    Currently in{" "}
                    <span className="font-mono font-bold text-primary">
                      {requisitionNo || "Current Draft"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadDrafts()}
                  disabled={refreshing || loadingDrafts}
                  className="grid size-11 shrink-0 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
                  title="Refresh draft list"
                  aria-label="Refresh draft list"
                >
                  <RefreshCw
                    className={cn(
                      "size-3.5",
                      (refreshing || loadingDrafts) && "animate-spin text-primary",
                    )}
                  />
                </button>
              </div>

              {/* Drafts List */}
              <div className="max-h-72 min-h-0 overflow-y-auto overscroll-contain divide-y divide-border/40 p-1.5">
                {draftLoadError && <p role="status" className="p-3 text-xs text-muted-foreground">Couldn’t refresh drafts. Use Refresh draft list to try again.</p>}
                {loadingDrafts ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                    <RefreshCw className="size-4 animate-spin text-primary" />
                    <span>Loading drafts…</span>
                  </div>
                ) : otherDraftsList.length > 0 ? (
                  otherDraftsList.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDraftsOpen(false);
                        router.push(`/app/requests/${item.id}/edit`);
                      }}
                      className="w-full rounded-lg p-2.5 text-left hover:bg-muted/70 transition-colors group flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                            {item.code}
                          </span>
                          {item.lineCount !== undefined && item.lineCount > 0 && (
                            <span className="rounded bg-muted px-1.5 py-0.2 text-[10px] font-medium text-muted-foreground">
                              {item.lineCount} pos
                            </span>
                          )}
                          {item.routeName && (
                            <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[10px] font-medium text-primary">
                              {item.routeName}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs font-medium text-foreground/90">
                          {item.roleName || "Untitled Request"}
                        </p>
                        {(item.updatedAt || item.createdAt) && (
                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="size-3" />
                            <span>
                              {formatRelativeTime(item.updatedAt || item.createdAt)}
                            </span>
                          </div>
                        )}
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                    </button>
                  ))
                ) : !draftLoadError && (
                  <div className="py-8 px-4 text-center text-xs text-muted-foreground space-y-1">
                    <p className="font-medium text-foreground">No other drafts found</p>
                    <p className="text-[11px]">
                      Any new drafts created will appear here for fast switching.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer shortcuts */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-3 py-1 text-xs">
                <Link
                  href="/app/requests/new"
                  onClick={() => setDraftsOpen(false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-primary transition-colors hover:bg-primary/10"
                >
                  <Plus className="size-3.5" />
                  <span>Start new request</span>
                </Link>
                <Link
                  href="/app/requests"
                  onClick={() => setDraftsOpen(false)}
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <span>View all</span>
                  <ExternalLink className="size-3" />
                </Link>
              </div>
            </PopoverContent>
          </Popover>

          {/* Autosave status indicator */}
          <div
            data-testid="autosave-indicator"
            className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium"
            role="status"
            aria-live="polite"
          >
            {saveStatus === "SAVING" && (
              <span className="inline-flex items-center gap-1 text-foreground">
                <RefreshCw aria-hidden="true" className="size-3 motion-safe:animate-spin" />
                <span>Saving…</span>
              </span>
            )}
            {saveStatus === "SAVED" && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                <span>{savedAt ? `Saved ${savedAt}` : "Saved"}</span>
              </span>
            )}
            {saveStatus === "ERROR" && (
              <span className="inline-flex items-center gap-1 text-destructive">
                <AlertCircle className="size-3.5" />
                <span>Save failed</span>
              </span>
            )}
            {saveStatus === "CONFLICT" && (
              <span className="inline-flex items-center gap-1 text-destructive font-semibold">
                <AlertCircle className="size-3.5" />
                <span>Draft conflict</span>
              </span>
            )}
            {saveStatus === "IDLE" && savedAt && (
              <span className="inline-flex items-center gap-1 text-muted-foreground/80">
                <Clock className="size-3" />
                <span>Saved {savedAt}</span>
              </span>
            )}
          </div>
          {saveStatus === "ERROR" && onRetrySave && (
            <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetrySave}>
              Retry save
            </Button>
          )}
        </div>



        <div className="order-2 flex min-w-0 items-center justify-end gap-1.5 sm:flex-wrap lg:col-start-2">


          {showValidationMessage && (
            <span id={validationId} data-testid="step-validation-message"
              role="status"
              className="min-w-0 break-words px-1 text-xs text-amber-700 lg:col-span-2 flex gap-2 items-center">
              <Icon icon='solar:shield-warning-line-duotone' className="text-amber-700" />
              {validationMessage}
            </span>
          )}

          {onDiscard && (
            <Button
              type="button"
              variant="ghost"
              data-testid="discard-draft-button"
              onClick={onDiscard}
              className="min-h-11 min-w-11 shrink-0 gap-1.5 px-2.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              title="Discard draft"
              aria-label="Discard draft"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Discard</span>
            </Button>
          )}

          {canGoBack && onBack && (
            <Button type="button" variant="outline" data-testid="wizard-back-button" onClick={onBack} className="min-h-11 min-w-11 gap-1.5 px-3 max-sm:whitespace-normal">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span>{backLabel}</span>
            </Button>
          )}

          {onContinue && (
            <Button
              type="button"
              data-testid="wizard-continue-button"
              aria-describedby={showValidationMessage ? validationId : undefined}
              disabled={continueDisabled}
              onClick={onContinue}
              className={`min-h-11 min-w-0 gap-1.5 px-3 text-center max-sm:whitespace-normal sm:px-5 ${styles.action}`}
            >
              {currentStep === 4
                ? <AiOrb state="idle" colorToken="--action-ink" size="sm" decorative />
                : null}
              <span>{continueLabel || defaultContinueLabel}</span>
              {currentStep !== 4 && <ArrowRight aria-hidden="true" className="size-4" />}
            </Button>
          )}


        </div>


      </div>
    </footer>
  );
}
