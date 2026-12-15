"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Users,
  AlertTriangle,
  History,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  MoreHorizontal,
  UserCheck,
  Ban,
  Clock,
} from "lucide-react";
import { SourcingCaseDetail, SourcingEventsResponse, SourcingEvent } from "@/lib/sourcing/types";
import { getCase, getCaseEvents } from "@/lib/sourcing/api";
import { CvSlots } from "@/components/sourcing/CvSlots";
import { InviteVendorsDialog } from "@/components/sourcing/InviteVendorsDialog";
import { ExtendDeadlinesDialog } from "@/components/sourcing/ExtendDeadlinesDialog";
import { NewBatchDialog } from "@/components/sourcing/NewBatchDialog";
import { CloseCollectionDialog } from "@/components/sourcing/CloseCollectionDialog";
import { CancelCaseDialog } from "@/components/sourcing/CancelCaseDialog";
import { ReassignCaseDialog } from "@/components/sourcing/ReassignCaseDialog";
import { RankedCandidatesTab } from "@/components/selection/RankedCandidatesTab";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MagicCard } from "@/components/ui/magic-card";
import { getComplementaryColor } from "@/lib/utils/colors";
import { cn } from "@/lib/utils";
import { formatSourcingDate, formatSourcingDateTime } from "@/lib/sourcing/date-utils";

interface PageProps {
  params: Promise<{
    caseId: string;
  }>;
}

function getAnswerStatusStyle(status: string, declineReason?: string | null) {
  if (status === "ACCEPTED") {
    return {
      chipLabel: "Accepted",
      pillStyle: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
      dotStyle: "bg-emerald-500",
    };
  }
  if (status === "INVITED") {
    return {
      chipLabel: "No answer yet",
      pillStyle: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
      dotStyle: "bg-amber-500",
    };
  }
  if (status === "DECLINED") {
    return {
      chipLabel: `Declined ${declineReason ? `(${declineReason})` : ""}`.trim(),
      pillStyle: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800",
      dotStyle: "bg-rose-500",
    };
  }
  if (status === "EXPIRED") {
    return {
      chipLabel: "Expired",
      pillStyle: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
      dotStyle: "bg-slate-400",
    };
  }
  return {
    chipLabel: "Closed",
    pillStyle: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    dotStyle: "bg-slate-400",
  };
}

interface CaseKpiCardProps {
  title: string;
  count: React.ReactNode;
  caption: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconBg: string;
  iconColor: string;
}

function CaseKpiCard({
  title,
  count,
  caption,
  Icon,
  color,
  iconBg,
  iconColor,
}: CaseKpiCardProps) {
  const complementary = getComplementaryColor(color);

  return (
    <MagicCard
      gradientColor={`${color}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${color}90`}
      className={cn(
        "group relative flex flex-col justify-between text-left p-3 sm:p-4.5 rounded-lg border border-border/80 transition-all duration-200 min-h-[105px] w-full select-none",
        "bg-card hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md"
      )}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-snug">
          {title}
        </span>
        <span
          className={cn(
            "size-6 sm:size-8 rounded-md flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs",
            iconBg,
            iconColor
          )}
        >
          <Icon className="size-3.5 sm:size-4" />
        </span>
      </div>

      <div className="mt-2.5 mb-1">
        <h2 className="block text-3xl sm:text-4xl font-medium tracking-tight text-foreground leading-none">
          {count}
        </h2>
      </div>

      <div className="truncate text-xs text-muted-foreground mt-auto">
        {caption}
      </div>
    </MagicCard>
  );
}

function SourcingCaseDetailContent({ params }: PageProps) {
  const { caseId } = use(params);
  const searchParams = useSearchParams();
  const initialAction = searchParams.get("action");

  // Main case data
  const [data, setData] = useState<SourcingCaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active tab: "vendors" | "cvs" | "activity"
  const [activeTab, setActiveTab] = useState<"vendors" | "cvs" | "activity">(searchParams.get("tab") === "candidates" ? "cvs" : "vendors");

  // Dialogs
  const [inviteDialogOpen, setInviteDialogOpen] = useState<boolean>(initialAction === "invite");
  const [extendDialogOpen, setExtendDialogOpen] = useState<boolean>(false);
  const [targetExtendInvitationId, setTargetExtendInvitationId] = useState<string | null>(null);
  const [newBatchDialogOpen, setNewBatchDialogOpen] = useState<boolean>(false);
  const [preselectedBatchVendorId, setPreselectedBatchVendorId] = useState<string | null>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState<boolean>(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState<boolean>(false);
  const [reassignDialogOpen, setReassignDialogOpen] = useState<boolean>(false);

  // Events tab state
  const [eventsData, setEventsData] = useState<SourcingEventsResponse | null>(null);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsPage, setEventsPage] = useState(1);
  const eventsPageSize = 20;

  useEffect(() => {
    let active = true;
    getCase(caseId)
      .then((res) => {
        if (active) {
          setData(res);
          setLoading(false);
          if (initialAction === "invite" && res.permissions.canInvite) {
            setInviteDialogOpen(true);
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setError(apiMsg || "Failed to load sourcing case.");
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [caseId, initialAction]);

  useEffect(() => {
    if (activeTab !== "activity") return;
    let active = true;
    getCaseEvents(caseId, eventsPage, eventsPageSize)
      .then((res) => {
        if (active) {
          setEventsData(res);
          setEventsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setEventsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [activeTab, caseId, eventsPage]);

  const reloadCase = () => {
    getCase(caseId)
      .then((res) => setData(res))
      .catch(() => {});
  };

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="p-12 text-center text-sm text-muted-foreground">
          Loading sourcing case...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        <Button
          variant="link"
          asChild
          className="p-0 h-auto text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 self-start"
        >
          <Link href="/app/sourcing">
            <ArrowLeft className="size-3.5" />
            <span>Back to My sourcing</span>
          </Link>
        </Button>
        <div className="p-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-sm text-destructive font-medium flex items-center gap-2.5">
          <AlertCircle className="size-5 shrink-0" />
          <span>{error || "Sourcing case not found."}</span>
        </div>
      </div>
    );
  }

  const { case: caseInfo, summaryText, board, duplicates, permissions, settings } = data;

  // Compute stage line active index
  // Stages: "Invite · Collect · CVs received"
  let currentStageIndex = 0; // Invite
  if (caseInfo.status === "COLLECTING") currentStageIndex = 1;
  else if (caseInfo.status === "CVS_RECEIVED" || caseInfo.status === "CLOSED_NO_CVS" || caseInfo.status === "CANCELLED") {
    currentStageIndex = 2;
  }

  const activeCvCount = board.reduce((acc, b) => acc + b.cvActive, 0);
  const openDeadlinesCount = board.filter((b) => b.isOpen).length;

  return (
    <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* Back Link */}
      <div>
        <Button
          variant="link"
          asChild
          className="p-0 h-auto text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 self-start"
        >
          <Link href="/app/sourcing">
            <ArrowLeft className="size-3.5" />
            <span>Back to My sourcing</span>
          </Link>
        </Button>
      </div>

      {/* Header Container (Essentials Card) */}
      <header className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-5">
        {/* Title, Route Chip, Status Warning & Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {caseInfo.requestNo}
              </h1>
              <span className="text-muted-foreground/60 text-lg font-light">·</span>
              <span className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
                {caseInfo.roleText || (
                  <>
                    {caseInfo.designation}{" "}
                    <span className="font-normal text-muted-foreground">({caseInfo.level})</span>
                  </>
                )}
              </span>
              <span
                data-testid="route-chip"
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap"
              >
                Route {caseInfo.route.code} · {caseInfo.route.name}
              </span>
              {!caseInfo.ownerCanAct && (
                <Badge
                  variant="outline"
                  tone="warning"
                  className="text-[10px] font-semibold px-2 py-0.5 inline-flex items-center gap-1"
                >
                  <AlertTriangle className="size-3" />
                  <span>No Procurement role</span>
                </Badge>
              )}
            </div>

            {/* Stage Line Stepper (Invite · Collect · CVs received) */}
            <div
              aria-label="Invite · Collect · CVs received"
              data-testid="stage-line"
              className="flex items-center gap-2 mt-2 text-xs"
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                  currentStageIndex === 0
                    ? "bg-primary/10 text-primary font-semibold ring-1 ring-inset ring-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className={cn("size-1.5 rounded-full shrink-0", currentStageIndex === 0 ? "bg-primary" : "bg-muted-foreground/50")} />
                Invite
              </span>
              <span className="text-muted-foreground/40 font-light">→</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                  currentStageIndex === 1
                    ? "bg-primary/10 text-primary font-semibold ring-1 ring-inset ring-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className={cn("size-1.5 rounded-full shrink-0", currentStageIndex === 1 ? "bg-primary" : "bg-muted-foreground/50")} />
                Collect
              </span>
              <span className="text-muted-foreground/40 font-light">→</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                  currentStageIndex === 2
                    ? "bg-primary/10 text-primary font-semibold ring-1 ring-inset ring-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className={cn("size-1.5 rounded-full shrink-0", currentStageIndex === 2 ? "bg-primary" : "bg-muted-foreground/50")} />
                CVs received
              </span>
            </div>
          </div>

          {/* Sourcing Summary Sentence & Header Actions */}
          <div className="sm:text-right space-y-2">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Status overview
              </span>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {summaryText}
              </p>
            </div>

            {/* Header Action Buttons (Reassign, Cancel) */}
            <div className="flex items-center sm:justify-end gap-2 pt-1">
              {permissions.canReassign && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReassignDialogOpen(true)}
                  className="h-8 px-3 text-xs font-medium rounded-lg border-border/80 hover:bg-muted/60"
                >
                  <UserCheck className="size-3.5 mr-1 text-primary" />
                  Reassign
                </Button>
              )}
              {caseInfo.status !== "CANCELLED" && caseInfo.status !== "CLOSED_NO_CVS" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCancelDialogOpen(true)}
                  className="h-8 px-2.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <Ban className="size-3.5 mr-1" />
                  Cancel case
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Fact Grid matching EssentialsStrip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-border/70 text-xs">
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Positions
            </span>
            <p className="font-semibold text-sm text-foreground">
              {caseInfo.positions} {caseInfo.positions === 1 ? "position" : "positions"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Deployment
            </span>
            <p className="font-medium text-foreground">
              {caseInfo.deploymentModel}, {caseInfo.location}
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Duration
            </span>
            <p className="font-medium text-foreground">
              {caseInfo.durationMonths} months
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Expected start
            </span>
            <p className="font-medium text-foreground">
              {formatSourcingDate(caseInfo.expectedStart)}
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Owner
            </span>
            <p className="font-medium text-foreground">
              {caseInfo.owner.displayName}
            </p>
          </div>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Opened
            </span>
            <p className="font-medium text-foreground">
              {formatSourcingDate(caseInfo.openedAt)} {caseInfo.daysOpen != null ? `(${caseInfo.daysOpen}d open)` : ""}
            </p>
          </div>
        </div>
      </header>

      {/* KPI Cards Row matching Requests standard */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <CaseKpiCard
          title="Agencies Invited"
          count={board.length}
          caption="Vendor engagement roster"
          Icon={Users}
          color="#2563eb"
          iconBg="bg-blue-500/10"
          iconColor="text-blue-600 dark:text-blue-400"
        />
        <CaseKpiCard
          title="Active CVs"
          count={activeCvCount}
          caption="Submitted candidate profiles"
          Icon={FileText}
          color="#10b981"
          iconBg="bg-emerald-500/10"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <CaseKpiCard
          title="Open Deadlines"
          count={openDeadlinesCount}
          caption="Active agency submission windows"
          Icon={Clock}
          color="#d97706"
          iconBg="bg-amber-500/10"
          iconColor="text-amber-600 dark:text-amber-400"
        />
        <CaseKpiCard
          title="Days Open"
          count={caseInfo.daysOpen ?? 0}
          caption="Total sourcing duration"
          Icon={History}
          color="#6366f1"
          iconBg="bg-indigo-500/10"
          iconColor="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      {/* Tabs Toolbar matching Requests standard */}
      <div
        role="group"
        aria-label="Case details tabs"
        className="inline-flex h-[38px] items-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50 shadow-2xs self-start"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={activeTab === "vendors"}
          onClick={() => setActiveTab("vendors")}
          className={cn(
            "h-7 px-3 text-xs font-medium rounded-md transition-all gap-1.5",
            activeTab === "vendors"
              ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Users className="size-3.5" />
          <span>Vendors</span>
          <span className="shrink-0 font-normal tabular-nums text-muted-foreground">
            ({board.length})
          </span>
        </Button>

        {permissions.canViewCvs && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={activeTab === "cvs"}
            onClick={() => setActiveTab("cvs")}
            className={cn(
              "h-7 px-3 text-xs font-medium rounded-md transition-all gap-1.5",
              activeTab === "cvs"
                ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="size-3.5" />
            <span>Candidates</span>
            <span className="shrink-0 font-normal tabular-nums text-muted-foreground">
              ({activeCvCount})
            </span>
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={activeTab === "activity"}
          onClick={() => setActiveTab("activity")}
          className={cn(
            "h-7 px-3 text-xs font-medium rounded-md transition-all gap-1.5",
            activeTab === "activity"
              ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <History className="size-3.5" />
          <span>Activity</span>
        </Button>
      </div>

      {/* Vendors Tab Content */}
      {activeTab === "vendors" && (
        <div className="space-y-4">
          {/* Actions Row */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs text-muted-foreground">
                Manage invited agencies, deadlines, and submission batches.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {permissions.canInvite && (
                <Button
                  onClick={() => setInviteDialogOpen(true)}
                  className="h-8 px-3.5 text-xs font-medium shadow-2xs"
                >
                  Invite vendors
                </Button>
              )}
              {permissions.canExtend && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTargetExtendInvitationId(null);
                    setExtendDialogOpen(true);
                  }}
                  className="h-8 px-3 text-xs font-medium border-border/80 hover:bg-muted/60"
                >
                  Extend deadlines
                </Button>
              )}
              {permissions.canNewBatch && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPreselectedBatchVendorId(null);
                    setNewBatchDialogOpen(true);
                  }}
                  className="h-8 px-3 text-xs font-medium border-border/80 hover:bg-muted/60"
                >
                  Ask for another batch
                </Button>
              )}
              {permissions.canClose && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCloseDialogOpen(true)}
                  className="h-8 px-3 text-xs font-medium border-destructive/40 text-destructive hover:bg-destructive/10"
                >
                  Close collection
                </Button>
              )}
            </div>
          </div>

          {/* Collection Board Table */}
          <section
            aria-labelledby="collection-board-heading"
            className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-border/80 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                <h2 id="collection-board-heading" className="text-base font-semibold text-foreground">
                  Agency Collection Board
                </h2>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  ({board.length})
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow className="border-b border-border/80 hover:bg-transparent">
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                      Vendor
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[110px]">
                      Batch
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                      Answer
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                      CV slots
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                      Deadline
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                      Last activity
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right w-[80px]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {board.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-sm text-muted-foreground">
                        No vendors invited yet. Click &quot;Invite vendors&quot; to begin sourcing profiles.
                      </TableCell>
                    </TableRow>
                  ) : (
                    board.map((row) => {
                      const { chipLabel, pillStyle, dotStyle } = getAnswerStatusStyle(row.status, row.declineReason);
                      return (
                        <TableRow
                          key={row.invitationId}
                          className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                        >
                          {/* Vendor */}
                          <TableCell className="py-3.5 px-4">
                            <div>
                              <span className="font-semibold text-xs sm:text-sm text-foreground block">
                                {row.vendor.name}
                              </span>
                              <span className="text-[11px] font-mono text-muted-foreground">
                                {row.vendor.code}
                              </span>
                            </div>
                          </TableCell>

                          {/* Batch */}
                          <TableCell className="py-3.5 px-4">
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                              Batch {row.batchNo}
                            </span>
                          </TableCell>

                          {/* Answer Chip with words */}
                          <TableCell className="py-3.5 px-4">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                                pillStyle
                              )}
                            >
                              <span className={cn("size-1.5 rounded-full shrink-0", dotStyle)} />
                              <span>{chipLabel}</span>
                            </span>
                          </TableCell>

                          {/* CV Slots (Rule 6 & 6b) */}
                          <TableCell className="py-3.5 px-4">
                            <CvSlots
                              cvActive={row.cvActive}
                              cvLimit={row.cvLimit}
                              isOpen={row.isOpen}
                            />
                          </TableCell>

                          {/* Deadline */}
                          <TableCell className="py-3.5 px-4 text-xs">
                            <span className="font-medium text-foreground block">
                              {row.deadlineText}
                            </span>
                            <span className="text-muted-foreground">
                              {formatSourcingDate(row.deadlineAt)}
                            </span>
                          </TableCell>

                          {/* Last Activity */}
                          <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                            {row.lastActivityAt ? formatSourcingDate(row.lastActivityAt) : "No activity"}
                          </TableCell>

                          {/* Row Actions Menu */}
                          <TableCell className="py-3.5 px-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="size-8 p-0"
                                  aria-label={`Actions for ${row.vendor.name}`}
                                >
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                {permissions.canExtend && row.isOpen && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setTargetExtendInvitationId(row.invitationId);
                                      setExtendDialogOpen(true);
                                    }}
                                  >
                                    Extend deadline
                                  </DropdownMenuItem>
                                )}
                                {permissions.canNewBatch && (
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setPreselectedBatchVendorId(row.vendor.vendorId);
                                      setNewBatchDialogOpen(true);
                                    }}
                                  >
                                    Ask for another batch
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Duplicates Panel (Rule 3 & M1: No vendor shown) */}
          {duplicates && duplicates.length > 0 && (
            <div className="@container min-w-0 overflow-hidden rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
                <h2 className="text-sm font-semibold text-foreground">
                  {duplicates.length} possible duplicate{duplicates.length === 1 ? "" : "s"}
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                Pairs of candidate profiles flagged with identical contact or identification details.
              </p>
              <div className="space-y-2 pt-1">
                {duplicates.map((dup, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-lg border border-border/70 bg-card flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {dup.candidateRef} and {dup.duplicateOfRef}: {dup.basisText}
                    </span>
                    <Badge variant="outline" tone="neutral" className="text-[11px]">
                      Flagged
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Activity Tab Content */}
      {activeTab === "activity" && (
        <section
          aria-labelledby="audit-trail-heading"
          className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card p-4 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <h2 id="audit-trail-heading" className="text-base font-semibold text-foreground flex items-center gap-2">
              <History className="size-4 text-primary" />
              <span>Case Audit Trail</span>
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {eventsData?.total || 0} event{eventsData?.total === 1 ? "" : "s"} recorded
            </span>
          </div>

          {eventsLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading audit events...
            </div>
          ) : !eventsData || eventsData.items.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No audit events recorded for this case yet.
            </div>
          ) : (
            <div className="space-y-3">
              {eventsData.items.map((ev: SourcingEvent, idx: number) => {
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {ev.actor.displayName}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({ev.actor.type.toLowerCase()})
                        </span>
                      </span>
                      <span className="tabular-nums">{formatSourcingDateTime(ev.at)}</span>
                    </div>
                    <p className="text-sm text-foreground font-normal">
                      {ev.text}
                    </p>
                  </div>
                );
              })}

              {/* Event Pagination */}
              {eventsData.total > eventsPageSize && (
                <div className="flex items-center justify-between pt-3 border-t border-border/70 text-xs text-muted-foreground">
                  <span>
                    Page {eventsPage} of {Math.ceil(eventsData.total / eventsPageSize)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventsPage((p) => Math.max(p - 1, 1))}
                      disabled={eventsPage <= 1 || eventsLoading}
                      className="h-8 px-2.5 text-xs font-medium"
                    >
                      <ChevronLeft className="size-3.5 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventsPage((p) => p + 1)}
                      disabled={eventsPage * eventsPageSize >= eventsData.total || eventsLoading}
                      className="h-8 px-2.5 text-xs font-medium"
                    >
                      Next
                      <ChevronRight className="size-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* CVs Tab Content (S5) */}
      {activeTab === "cvs" && permissions.canViewCvs && (
        <div className="space-y-6">
          <RankedCandidatesTab key={caseInfo.caseId} caseId={caseInfo.caseId} lineId={caseInfo.lineId} />
        </div>
      )}

      {/* Invite Vendors Dialog Component */}
      <InviteVendorsDialog
        caseId={caseInfo.caseId}
        settings={settings}
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        onSuccess={reloadCase}
      />

      {/* Extend Deadlines Dialog */}
      <ExtendDeadlinesDialog
        caseId={caseInfo.caseId}
        open={extendDialogOpen}
        onOpenChange={setExtendDialogOpen}
        invitations={board
          .filter((b) => b.isOpen)
          .map((b) => ({
            invitationId: b.invitationId,
            vendorName: b.vendor.name,
            batchNo: b.batchNo,
            deadlineAt: b.deadlineAt,
            deadlineText: b.deadlineText,
          }))}
        targetInvitationId={targetExtendInvitationId}
        maxExtensionDays={settings.extensionMaxDays || 15}
        onSuccess={reloadCase}
      />

      {/* New Batch Dialog */}
      <NewBatchDialog
        caseId={caseInfo.caseId}
        open={newBatchDialogOpen}
        onOpenChange={setNewBatchDialogOpen}
        previouslyInvitedVendors={Array.from(
          new Map(
            board.map((b) => [
              b.vendor.vendorId,
              {
                vendorId: b.vendor.vendorId,
                name: b.vendor.name,
                code: b.vendor.code,
                currentBatchNo: b.batchNo,
              },
            ])
          ).values()
        )}
        preselectedVendorId={preselectedBatchVendorId}
        settings={settings}
        onSuccess={reloadCase}
      />

      {/* Close Collection Dialog */}
      <CloseCollectionDialog
        caseId={caseInfo.caseId}
        cvCount={board.reduce((acc, b) => acc + b.cvActive, 0)}
        open={closeDialogOpen}
        onOpenChange={setCloseDialogOpen}
        onSuccess={reloadCase}
      />

      {/* Cancel Case Dialog */}
      <CancelCaseDialog
        caseId={caseInfo.caseId}
        requestNo={caseInfo.requestNo}
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        onSuccess={reloadCase}
      />

      {/* Reassign Case Dialog */}
      <ReassignCaseDialog
        caseId={caseInfo.caseId}
        requestNo={caseInfo.requestNo}
        currentOwnerName={caseInfo.owner.displayName}
        open={reassignDialogOpen}
        onOpenChange={setReassignDialogOpen}
        onSuccess={reloadCase}
      />
    </div>
  );
}

export default function SourcingCaseDetailPage(props: PageProps) {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading sourcing case...
          </div>
        </div>
      }
    >
      <SourcingCaseDetailContent {...props} />
    </React.Suspense>
  );
}
