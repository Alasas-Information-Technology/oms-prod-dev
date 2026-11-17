"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Folder,
  FolderOpen,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  fetchRequisitionDrafts,
  type RequisitionDraftItem,
} from "@/lib/request-flow/api";
import { WIZARD_STEPS } from "./WizardRail";
import { Badge } from "../ui/badge";

export type SaveStatus = "IDLE" | "SAVING" | "SAVED" | "ERROR" | "CONFLICT";

export interface WizardToolbarProps {
  presentation?: 'worksheet';
  draftId?: string | null;
  requisitionNo?: string | null;
  currentStep: number;
  totalSteps?: number;
  returnToReview?: boolean;
  saveStatus?: SaveStatus;
  savedAt?: string;
  continueDisabled?: boolean;
  continueLabel?: string;
  validationMessage?: string | null;
  completedSteps?: Set<number>;
  onBack?: () => void;
  onContinue?: () => void;
  onDiscard?: () => void;
  onStepClick?: (step: number) => void;
  /**
   * Optional custom other drafts list. If omitted, WizardToolbar
   * automatically fetches open drafts from the draft APIs.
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
  presentation,
  draftId,
  requisitionNo,
  currentStep,
  totalSteps = WIZARD_STEPS.length,
  returnToReview = false,
  saveStatus = "IDLE",
  savedAt,
  continueDisabled = false,
  continueLabel,
  validationMessage,
  completedSteps = new Set(),
  onBack,
  onContinue,
  onDiscard,
  onStepClick,
  otherDrafts: initialOtherDrafts,
}: WizardToolbarProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [fetchedDrafts, setFetchedDrafts] = useState<RequisitionDraftItem[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState(!initialOtherDrafts);
  const [refreshing, setRefreshing] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const drafts = initialOtherDrafts ?? fetchedDrafts;

  const loadDrafts = useCallback(async () => {
    if (initialOtherDrafts) return;
    setRefreshing(true);
    try {
      const items = await fetchRequisitionDrafts(15);
      setFetchedDrafts(items);
    } catch {
      // Non-blocking for toolbar
    } finally {
      setRefreshing(false);
      setLoadingDrafts(false);
    }
  }, [initialOtherDrafts]);

  useEffect(() => {
    if (initialOtherDrafts) return;
    let active = true;
    fetchRequisitionDrafts(15)
      .then((items) => {
        if (active) setFetchedDrafts(items);
      })
      .catch(() => {
        if (active) setFetchedDrafts([]);
      })
      .finally(() => {
        if (active) setLoadingDrafts(false);
      });
    return () => {
      active = false;
    };
  }, [initialOtherDrafts]);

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

  const currentStepDef =
    WIZARD_STEPS.find((s) => s.number === currentStep) || WIZARD_STEPS[0];

  const defaultContinueLabel = returnToReview
    ? "Update and return to Review"
    : currentStep === totalSteps
      ? "Get route advice"
      : "Continue";

  const backLabel = returnToReview ? "Cancel to Review" : "Back";
  const canGoBack = currentStep > 1 || returnToReview;

  return (
    <footer
      role="region"
      aria-label="Requisition wizard navigation"
      className={presentation ? "relative z-40 w-full shrink-0 border-t border-border bg-background px-3 sm:px-6" : "sticky bottom-4 z-40 w-full px-5"}
    >
      <div data-worksheet-toolbar={presentation} className={presentation ? "mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2" : `mx-auto flex w-full items-center justify-between gap-3
      px-4 py-2.5 sm:px-2 sm:py-3 
      flex-wrap lg:flex-nowrap
      border border-gray-300/50 dark:border-white/5
      bg-secondary/95 backdrop-blur-md 
      supports-[backdrop-filter]:bg-card/30 
      supports-[backdrop-filter]:dark:bg-secondary/30 
      shadow-[0_-4px_20px_rgba(0,0,0,0.06)] 
      dark:shadow-[0_-4px_24px_rgba(0,0,0,0.35)]
      rounded-xl
      transition-all`}>

        {/* ============================================================== */}
        {/* 1. LEFT: Requisition ID & Quick Draft Switcher & Autosave      */}
        {/* ============================================================== */}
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
          <Popover open={draftsOpen} onOpenChange={setDraftsOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn(
                  "gap-1.5 px-2.5 text-xs font-medium border-border/90 bg-background/80 hover:bg-muted transition-colors",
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
                <span className="sm:hidden">Drafts</span>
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
              className="w-84 sm:w-96 p-0 shadow-2xl rounded-xl border border-border bg-card overflow-hidden"
            >
              {/* Header */}
              <div className="border-b border-border/60 bg-muted/40 px-3.5 py-2.5 flex items-center justify-between">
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
                  className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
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
              <div className="max-h-72 overflow-y-auto divide-y divide-border/40 p-1.5">
                {loadingDrafts ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                    <RefreshCw className="size-4 animate-spin text-primary" />
                    <span>Querying draft APIs…</span>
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
                ) : (
                  <div className="py-8 px-4 text-center text-xs text-muted-foreground space-y-1">
                    <p className="font-medium text-foreground">No other drafts found</p>
                    <p className="text-[11px]">
                      Any new drafts created will appear here for fast switching.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer shortcuts */}
              <div className="border-t border-border/60 bg-muted/20 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <Link
                  href="/app/requests/new"
                  onClick={() => setDraftsOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-primary hover:bg-primary/10 transition-colors"
                >
                  <Plus className="size-3.5" />
                  <span>Start new request</span>
                </Link>
                <Link
                  href="/app/requests"
                  onClick={() => setDraftsOpen(false)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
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
            className={presentation ? "inline-flex items-center gap-1.5 text-xs font-medium" : "hidden sm:inline-flex items-center gap-1.5 text-xs font-medium"}
            role="status"
            aria-live="polite"
          >
            {saveStatus === "SAVING" && (
              <span className="inline-flex items-center gap-1 text-primary">
                <RefreshCw className="size-3 motion-safe:animate-spin" />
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
                <span>Save failed. Retrying…</span>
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
        </div>

        {/* ============================================================== */}
        {/* 2. CENTER: Step counter & Step indicator                       */}
        {/* ============================================================== */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Step Pill */}
          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground">
            <span className="font-semibold text-primary">
              {returnToReview ? (
                "Review Mode"
              ) : (
                `Step ${currentStep} of ${totalSteps}`
              )}
            </span>
            <span className="text-muted-foreground/60">•</span>
            <span className="text-muted-foreground font-medium truncate max-w-[130px] sm:max-w-[180px]">
              {returnToReview ? "Editing from Review" : presentation && currentStep === 2 ? "Work details" : currentStepDef.label}
            </span>
          </div>

          {/* Mini step dots (tablet/desktop) */}
          <div className={presentation ? "flex items-center gap-0.5" : "hidden md:flex items-center gap-1"} aria-hidden={presentation ? undefined : true}>
            {WIZARD_STEPS.slice(0, totalSteps).map((s) => {
              const isCurrent = s.number === currentStep;
              const isCompleted = completedSteps.has(s.number);
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => onStepClick?.(s.number)}
                  disabled={!onStepClick || (Boolean(presentation) && s.number > currentStep && !isCompleted)}
                  aria-current={presentation && isCurrent ? "step" : undefined}
                  className={cn(
                    presentation ? "size-11 rounded text-xs tabular-nums text-foreground disabled:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" : "size-2 rounded-full transition-all",
                    isCurrent && (presentation ? "bg-primary text-primary-foreground" : "size-2.5 bg-primary ring-2 ring-primary/30"),
                    !presentation && !isCurrent && isCompleted && "bg-primary/50 hover:bg-primary",
                    !presentation && !isCurrent && !isCompleted && "bg-muted-foreground/25",
                  )}
                  aria-label={presentation ? `Step ${s.number}: ${s.label}` : undefined}
                  title={`Step ${s.number}: ${s.label}`}
                >{presentation ? s.number : null}</button>
              );
            })}
          </div>
        </div>

        {/* ============================================================== */}
        {/* 3. RIGHT: Actions (Advance, Go Back, Discard)                  */}
        {/* ============================================================== */}
        <div className={presentation ? "flex min-w-0 flex-wrap items-center justify-end gap-2 ml-auto" : "flex items-center gap-2 sm:gap-2.5 ml-auto sm:ml-0"}>
          {/* Discard Requisition */}
          {onDiscard && (
            <button
              type="button"
              data-testid="discard-draft-button"
              onClick={onDiscard}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
              title="Discard this requisition draft"
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">Discard</span>
            </button>
          )}

          {/* Go Back */}
          {canGoBack && onBack && (
            <button
              type="button"
              data-testid="wizard-back-button"
              onClick={onBack}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 sm:px-4 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors shadow-2xs"
            >
              <ArrowLeft className="size-3.5" />
              <span>{backLabel}</span>
            </button>
          )}

          {/* Advance / Continue */}
          <div className="relative flex flex-col items-end">
            <Button
              type="button"
              data-testid={presentation && currentStep === totalSteps && !returnToReview ? "get-advice-button" : "wizard-continue-button"}
              disabled={continueDisabled}
              onClick={onContinue}
              icon={ArrowRight}
              iconPlacement="right"
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-primary px-4 sm:px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all shadow-sm active:scale-[0.98]"
            >
              <span>{continueLabel || defaultContinueLabel}</span>

            </Button>

            {/* Validation error hint */}
            {continueDisabled && validationMessage && (
              <span
                data-testid="step-validation-message"
                className={presentation ? "max-w-56 text-right text-xs text-destructive" : "absolute -top-7 right-0 whitespace-nowrap rounded bg-destructive/90 px-2 py-0.5 text-[10px] font-medium text-destructive-foreground shadow-sm"}
                role="status"
              >
                {validationMessage}
              </span>
            )}
          </div>
        </div>
      </div>
    </footer >
  );
}
