"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState, useEffect, useMemo, useCallback } from "react";
import { AlertTriangle, Building2, Calendar, Check, Clock, Copy, ExternalLink, FileStack, FileText, RefreshCw, Search, Sparkles, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  localDraftRepository,
  isDraftEmpty,
} from "@/lib/requisition/repository";
import { formatAmount } from "@/lib/money";
import { estimate, months } from "@/lib/requisition/services";
import type { Request } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface DraftManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
  currentDraftId?: string;
  onResumeDraft?: (draft: Request) => void;
  onDraftsChange?: () => void;
}

type DraftFilterType = "all" | "with-roles" | "blank";
type DraftSortType = "recent" | "amount-desc" | "roles-desc" | "expiry-asc";

function calculateDraftTotalEstimate(draft: Request): number {
  if (!draft.lines || draft.lines.length === 0) return 0;
  const durationMonths =
    draft.engagementStart && draft.engagementEnd
      ? months(draft.engagementStart, draft.engagementEnd).totalMonths || 12
      : 12;

  let total = 0;
  for (const line of draft.lines) {
    if (line.amountOverride && line.amountOverride > 0) {
      total += line.amountOverride;
    } else if (line.band) {
      total += estimate(line.band, durationMonths).total;
    } else if (line.allocations && line.allocations.length > 0) {
      total += line.allocations.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    }
  }
  return total;
}

function calculateDraftHeadcount(draft: Request): number {
  if (!draft.lines || draft.lines.length === 0) return 0;
  return draft.lines.reduce((acc, l) => acc + (l.resources || 1), 0);
}

function getDraftExpiryDays(draft: Request, retentionDays = 60): number {
  if (!draft.updatedAt) return retentionDays;
  const ageMs = Date.now() - new Date(draft.updatedAt).getTime();
  const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
  return Math.max(0, retentionDays - ageDays);
}

function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return "Just now";
  const ms = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(ms / (60 * 1000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export function DraftManagementModal({
  open,
  onOpenChange,
  userId = "usr-omar",
  currentDraftId,
  onResumeDraft,
  onDraftsChange,
}: DraftManagementModalProps) {
  const [drafts, setDrafts] = useState<Request[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DraftFilterType>("all");
  const [sortBy, setSortBy] = useState<DraftSortType>("recent");

  // Discard dialog state
  const [discardAnchor, setDiscardAnchor] = useState<HTMLElement>();
  const [draftToDiscard, setDraftToDiscard] = useState<Request | null>(null);
  const [isDiscarding, setIsDiscarding] = useState(false);

  // Clean empty drafts dialog state
  const [cleanEmptyModalOpen, setCleanEmptyModalOpen] = useState(false);
  const [isCleaningEmpty, setIsCleaningEmpty] = useState(false);

  // Copied code tracker
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Load user drafts
  const fetchDrafts = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await localDraftRepository.list(userId);
      setDrafts(list);
    } catch {
      setDrafts([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (open) {
      fetchDrafts();
    }
  }, [open, fetchDrafts]);

  // Copy code handler
  const handleCopyCode = async (code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied ${code} to clipboard`);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      toast.error("Failed to copy code to clipboard");
    }
  };

  // Duplicate draft
  const handleDuplicate = async (draft: Request) => {
    try {
      const duplicated = await localDraftRepository.duplicate(draft.id, userId);
      if (duplicated) {
        toast.success(`Duplicated as ${duplicated.code || duplicated.number}`);
        await fetchDrafts();
        onDraftsChange?.();
      }
    } catch {
      toast.error("Failed to duplicate draft");
    }
  };

  // Discard confirmed
  const handleConfirmDiscard = async () => {
    if (!draftToDiscard) return;
    setIsDiscarding(true);
    try {
      await localDraftRepository.discard(draftToDiscard.id, userId);
      toast.success(`Discarded draft ${draftToDiscard.code || draftToDiscard.number}`);
      setDraftToDiscard(null);
      await fetchDrafts();
      onDraftsChange?.();
    } catch {
      toast.error("Failed to discard draft");
    } finally {
      setIsDiscarding(false);
    }
  };

  // Clean all empty drafts
  const handleConfirmCleanEmpty = async () => {
    setIsCleaningEmpty(true);
    try {
      const emptyDrafts = drafts.filter((d) => isDraftEmpty(d) && d.id !== currentDraftId);
      for (const d of emptyDrafts) {
        await localDraftRepository.discard(d.id, userId);
      }
      toast.success(`Removed ${emptyDrafts.length} empty draft${emptyDrafts.length === 1 ? "" : "s"}`);
      setCleanEmptyModalOpen(false);
      await fetchDrafts();
      onDraftsChange?.();
    } catch {
      toast.error("Failed to clean empty drafts");
    } finally {
      setIsCleaningEmpty(false);
    }
  };

  // Resume draft
  const handleResume = (draft: Request) => {
    onOpenChange(false);
    onResumeDraft?.(draft);
  };

  // Compute counts and metrics
  const totalDraftsCount = drafts.length;
  const emptyDraftsCount = useMemo(
    () => drafts.filter((d) => isDraftEmpty(d) && d.id !== currentDraftId).length,
    [drafts, currentDraftId]
  );
  const withRolesCount = useMemo(
    () => drafts.filter((d) => (d.lines?.length || 0) > 0).length,
    [drafts]
  );

  const totalEstimatedCostAcrossDrafts = useMemo(() => {
    return drafts.reduce((sum, d) => sum + calculateDraftTotalEstimate(d), 0);
  }, [drafts]);

  const totalHeadcountAcrossDrafts = useMemo(() => {
    return drafts.reduce((sum, d) => sum + calculateDraftHeadcount(d), 0);
  }, [drafts]);

  // Filter & Search
  const filteredDrafts = useMemo(() => {
    let result = [...drafts];

    // Filter type
    if (filter === "with-roles") {
      result = result.filter((d) => (d.lines?.length || 0) > 0);
    } else if (filter === "blank") {
      result = result.filter((d) => isDraftEmpty(d));
    }

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((d) => {
        const codeMatch = (d.code || d.number || "").toLowerCase().includes(q);
        const titleMatch = (d.title || "").toLowerCase().includes(q);
        const justMatch = (d.justification || "").toLowerCase().includes(q);
        const deptMatch = (d.departmentName || "").toLowerCase().includes(q);
        const orgMatch = (d.orgUnitName || "").toLowerCase().includes(q);
        const roleMatch = d.lines?.some(
          (l) =>
            l.designationName?.toLowerCase().includes(q) ||
            l.designationId?.toLowerCase().includes(q)
        );
        return codeMatch || titleMatch || justMatch || deptMatch || orgMatch || roleMatch;
      });
    }

    // Sort
    if (sortBy === "recent") {
      result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    } else if (sortBy === "amount-desc") {
      result.sort((a, b) => calculateDraftTotalEstimate(b) - calculateDraftTotalEstimate(a));
    } else if (sortBy === "roles-desc") {
      result.sort((a, b) => (b.lines?.length || 0) - (a.lines?.length || 0));
    } else if (sortBy === "expiry-asc") {
      result.sort((a, b) => getDraftExpiryDays(a) - getDraftExpiryDays(b));
    }

    return result;
  }, [drafts, filter, search, sortBy]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl! p-0 gap-0 overflow-hidden sm:rounded-2xl border border-border/80 shadow-2xl bg-card">
          {/* Header Strip with Gradient Brand Line */}
          <div className="h-1.5 w-full bg-gradient-to-r from-secondary via-accent to-primary" />

          {/* Modal Header */}
          <div className="p-6 pb-4 border-b border-border/70 bg-card/60 backdrop-blur-xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
                  <FileStack className="size-6 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <DialogTitle className="text-xl font-bold font-heading text-foreground tracking-tight">
                      Requisition Drafts
                    </DialogTitle>
                    <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5 rounded-full">
                      {totalDraftsCount} Total
                    </Badge>
                  </div>
                  <DialogDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    Manage, resume, duplicate, or discard your in-progress requisition drafts.
                  </DialogDescription>
                </div>
              </div>

              {emptyDraftsCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(event) => { setDiscardAnchor(event.currentTarget); setCleanEmptyModalOpen(true); }}
                  className="hidden sm:inline-flex text-xs h-8 text-muted-foreground hover:text-destructive hover:border-destructive/40 border-border/70 cursor-pointer"
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  Clean {emptyDraftsCount} empty
                </Button>
              )}
            </div>

            {/* Quick Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Active Drafts
                </span>
                <span className="text-lg font-bold text-foreground">
                  {totalDraftsCount}
                </span>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Configured Roles
                </span>
                <span className="text-lg font-bold text-foreground">
                  {withRolesCount} <span className="text-xs text-muted-foreground font-normal">({totalHeadcountAcrossDrafts} positions)</span>
                </span>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Est. Value (AED)
                </span>
                <span className="text-lg font-bold text-primary">
                  {formatAmount(totalEstimatedCostAcrossDrafts)}
                </span>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col justify-between">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Clock className="size-3 text-muted-foreground" />
                  Retention Policy
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  60-day auto cleanup
                </span>
              </div>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              {/* Search bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by code, title, role, or department..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-8 h-9 text-xs sm:text-sm bg-card dark:bg-background border-border/80 focus-visible:ring-primary/30"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Filter tabs & Sort */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <div className="flex items-center bg-muted/40 p-1 rounded-lg border border-border/60 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setFilter("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
                      filter === "all"
                        ? "bg-card dark:bg-background text-foreground shadow-2xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({totalDraftsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("with-roles")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
                      filter === "with-roles"
                        ? "bg-card dark:bg-background text-foreground shadow-2xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    With Roles ({withRolesCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter("blank")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer",
                      filter === "blank"
                        ? "bg-card dark:bg-background text-foreground shadow-2xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Blank ({emptyDraftsCount})
                  </button>
                </div>

                {/* Sort selector */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as DraftSortType)}
                  className="h-9 px-2.5 text-xs bg-card dark:bg-background border border-border/80 rounded-lg text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
                >
                  <option value="recent">Recently updated</option>
                  <option value="amount-desc">Value (High to Low)</option>
                  <option value="roles-desc">Most Roles</option>
                  <option value="expiry-asc">Expiring soon</option>
                </select>
              </div>
            </div>
          </div>

          {/* Modal Body: Drafts List */}
          <div className="max-h-[58vh] overflow-y-auto p-6 flex flex-col gap-3.5 bg-muted/10">
            {isLoading ? (
              <div className="py-16 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                <RefreshCw className="size-5 animate-spin text-primary" />
                <span>Loading drafts...</span>
              </div>
            ) : filteredDrafts.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
                <div className="size-14 rounded-2xl bg-muted/40 border border-border/70 flex items-center justify-center text-muted-foreground">
                  <FileText className="size-7 opacity-60" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">
                    {search ? "No drafts match your search" : "No saved drafts"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    {search
                      ? "Try adjusting your search keywords or clear filters to see all available drafts."
                      : "New drafts are created automatically when you start a requisition and remain available for 60 days."}
                  </p>
                </div>
                {search && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setFilter("all");
                    }}
                    className="text-xs h-8 mt-2 cursor-pointer"
                  >
                    Clear search filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredDrafts.map((d) => {
                  const code = d.code || d.number || "DRAFT";
                  const isCurrent = d.id === currentDraftId;
                  const linesCount = d.lines?.length || 0;
                  const headcount = calculateDraftHeadcount(d);
                  const totalCost = calculateDraftTotalEstimate(d);
                  const expiryDays = getDraftExpiryDays(d);
                  const isBlank = isDraftEmpty(d);
                  const primaryRole =
                    d.lines?.[0]?.designationName ||
                    d.lines?.[0]?.designationId ||
                    (d.title && d.title !== "Untitled Requisition" ? d.title : "Untitled draft");

                  return (
                    <div
                      key={d.id}
                      className={cn(
                        "relative flex flex-col justify-between rounded-xl border bg-card p-4 transition-all hover:shadow-md",
                        isCurrent
                          ? "border-primary/60 bg-primary/[0.02] ring-1 ring-primary/40 shadow-xs"
                          : "border-border/70 hover:border-border"
                      )}
                    >
                      {/* Top Row: Code, Badges, Expiry */}
                      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border/50">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-foreground bg-muted px-2 py-0.5 rounded border border-border/60">
                            {code}
                          </span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(code)}
                                  className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted/60 transition-colors cursor-pointer"
                                  aria-label={`Copy draft reference ${code}`}
                                >
                                  {copiedCode === code ? (
                                    <Check className="size-3.5 text-emerald-500" />
                                  ) : (
                                    <Copy className="size-3.5" />
                                  )}
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">
                                Copy reference
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          {isCurrent && (
                            <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold px-1.5 py-0">
                              Currently Open
                            </Badge>
                          )}

                          {isBlank && (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/70">
                              Blank
                            </Badge>
                          )}
                        </div>

                        {/* Expiry / Last Saved */}
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground shrink-0">
                          <Clock className="size-3" />
                          <span>{formatRelativeTime(d.updatedAt)}</span>
                          <span className="text-muted-foreground/60">&bull;</span>
                          <span
                            className={cn(
                              "font-medium",
                              expiryDays <= 7 ? "text-amber-600 dark:text-amber-400 font-bold" : "text-muted-foreground"
                            )}
                          >
                            {expiryDays}d left
                          </span>
                        </div>
                      </div>

                      {/* Middle: Title, Placement, Roles */}
                      <div className="py-3 flex flex-col gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-foreground tracking-tight line-clamp-1">
                            {primaryRole}
                          </h4>
                          {d.justification && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-1 italic">
                              &ldquo;{d.justification}&rdquo;
                            </p>
                          )}
                        </div>

                        {/* Department & Org Placement */}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <div className="flex items-center gap-1">
                            <Building2 className="size-3.5 text-muted-foreground/70" />
                            <span className="truncate max-w-[150px]">
                              {d.departmentName || "Digital Security"}
                            </span>
                          </div>
                          {d.fiscalYear && (
                            <div className="flex items-center gap-1">
                              <Calendar className="size-3.5 text-muted-foreground/70" />
                              <span>{d.fiscalYear}</span>
                            </div>
                          )}
                        </div>

                        {/* Roles & Headcount Pill Strip */}
                        {linesCount > 0 ? (
                          <div className="flex items-center gap-2 pt-1 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20">
                              <Users className="size-3" />
                              {linesCount} role{linesCount === 1 ? "" : "s"} ({headcount} pos)
                            </span>
                            {totalCost > 0 && (
                              <span className="text-[11px] font-semibold text-foreground bg-muted/60 px-2 py-0.5 rounded-full border border-border/60">
                                AED {formatAmount(totalCost)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-[11px] text-muted-foreground/80 italic pt-1">
                            No roles configured in Step 2 yet
                          </div>
                        )}
                      </div>

                      {/* Bottom Actions Row */}
                      <div className="pt-2.5 border-t border-border/50 flex items-center justify-between gap-2 mt-auto">
                        <div className="flex items-center gap-1.5">
                          {/* Duplicate action */}
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDuplicate(d)}
                                  className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                >
                                  <Copy className="size-3.5 mr-1" />
                                  <span>Duplicate</span>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">
                                Create an identical copy with a new code
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          {/* Discard action */}
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={(event) => { setDiscardAnchor(event.currentTarget); setDraftToDiscard(d); }}
                                  className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs">
                                Permanently discard this draft
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>

                        {/* Resume / Open */}
                        {isCurrent ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled
                            className="h-8 px-3 text-xs font-semibold opacity-70"
                          >
                            Currently Editing
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleResume(d)}
                            data-testid="continue-draft-btn"
                            className="h-8 px-3.5 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                          >
                            <span>Continue draft</span>
                            <ExternalLink className="size-3.5 ml-1.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-card border-t border-border/70 flex items-center justify-between">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" />
              <span>Drafts are saved automatically as you make changes.</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 px-4 text-xs font-semibold cursor-pointer"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Safety Confirmation Dialog for Discarding a Single Draft */}
      <AlertDialog anchor={discardAnchor}
        open={Boolean(draftToDiscard)}
        onOpenChange={(isOpen) => !isOpen && setDraftToDiscard(null)}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-2">
              <AlertTriangle className="size-5" />
            </div>
            <AlertDialogTitle>Discard draft {draftToDiscard?.code || draftToDiscard?.number}?</AlertDialogTitle>
            <AlertDialogDescription>
              All configured roles, lines, and justification text in this draft will be permanently deleted. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0 mt-3">
            <AlertDialogCancel asChild><Button
              type="button"
              variant="outline"
              disabled={isDiscarding}
              onClick={() => setDraftToDiscard(null)}
              className="min-h-[40px] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button></AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={isDiscarding}
              onClick={handleConfirmDiscard}
              className="min-h-[40px] text-xs font-semibold cursor-pointer"
            >
              {isDiscarding ? "Discarding..." : "Discard draft"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Safety Confirmation Dialog for Cleaning All Empty Drafts */}
      <AlertDialog anchor={discardAnchor} open={cleanEmptyModalOpen} onOpenChange={setCleanEmptyModalOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-2">
              <Trash2 className="size-5" />
            </div>
            <AlertDialogTitle>Clean up {emptyDraftsCount} empty drafts?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove all blank drafts that have no justification text and no configured roles. Non-empty drafts will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              data-confirm-cancel=""
              type="button"
              variant="outline"
              disabled={isCleaningEmpty}
              onClick={() => setCleanEmptyModalOpen(false)}
              className="min-h-[40px] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isCleaningEmpty}
              onClick={handleConfirmCleanEmpty}
              className="min-h-[40px] text-xs font-semibold cursor-pointer"
            >
              {isCleaningEmpty ? "Cleaning..." : "Remove empty drafts"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
