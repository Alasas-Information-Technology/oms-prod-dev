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
import { SourcingCvsTab } from "@/components/sourcing/SourcingCvsTab";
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
import { formatSourcingDate, formatSourcingDateTime } from "@/lib/sourcing/date-utils";

interface PageProps {
  params: Promise<{
    caseId: string;
  }>;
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
  const [activeTab, setActiveTab] = useState<"vendors" | "cvs" | "activity">("vendors");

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
      <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 text-center text-sm text-[var(--text-muted)]">
        Loading sourcing case...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 space-y-4">
        <Link
          href="/app/sourcing"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-4" />
          Back to My sourcing
        </Link>
        <div className="p-6 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 text-sm text-[var(--danger)] font-medium">
          {error || "Sourcing case not found."}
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

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Back Link */}
      <div>
        <Link
          href="/app/sourcing"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary-dark)] hover:underline min-h-[32px]"
        >
          <ArrowLeft className="size-4" />
          Back to My sourcing
        </Link>
      </div>

      {/* Header Container */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 shadow-xs">
        {/* Title and Route Line */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {caseInfo.requestNo} · {caseInfo.designation} ({caseInfo.level})
              </h1>
              <Badge
                variant="outline"
                className="border-[var(--border)] text-xs font-normal text-[var(--text-secondary)] py-0.5 px-2.5"
              >
                {caseInfo.route.name}
              </Badge>
              {!caseInfo.ownerCanAct && (
                <Badge
                  variant="outline"
                  className="border-[var(--warning)]/50 bg-[var(--warning)]/10 text-[var(--warning)] text-xs font-medium py-0.5 px-2"
                >
                  <AlertTriangle className="size-3 mr-1" />
                  No Procurement role
                </Badge>
              )}
            </div>

            {/* Stage Line (Invite · Collect · CVs received) */}
            <div aria-label="Invite · Collect · CVs received" data-testid="stage-line" className="flex items-center gap-2 mt-2 text-xs font-medium">
              <span
                className={
                  currentStageIndex === 0
                    ? "text-[var(--primary-dark)] font-bold underline underline-offset-4"
                    : "text-[var(--text-muted)]"
                }
              >
                Invite
              </span>
              <span className="text-[var(--border)]">•</span>
              <span
                className={
                  currentStageIndex === 1
                    ? "text-[var(--primary-dark)] font-bold underline underline-offset-4"
                    : "text-[var(--text-muted)]"
                }
              >
                Collect
              </span>
              <span className="text-[var(--border)]">•</span>
              <span
                className={
                  currentStageIndex === 2
                    ? "text-[var(--primary-dark)] font-bold underline underline-offset-4"
                    : "text-[var(--text-muted)]"
                }
              >
                CVs received
              </span>
            </div>
          </div>

          {/* Sourcing Summary Sentence & Header Actions */}
          <div className="sm:text-right space-y-2">
            <div>
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Status overview
              </span>
              <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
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
                  className="min-h-[36px] text-xs font-medium border-[var(--border)]"
                >
                  <UserCheck className="size-3.5 mr-1" />
                  Reassign
                </Button>
              )}
              {caseInfo.status !== "CANCELLED" && caseInfo.status !== "CLOSED_NO_CVS" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCancelDialogOpen(true)}
                  className="min-h-[36px] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger)]"
                >
                  <Ban className="size-3.5 mr-1" />
                  Cancel case
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Fact Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-[var(--border)]/70 text-xs text-[var(--text-secondary)]">
          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Positions</span>
            <p className="font-semibold text-sm text-[var(--text-primary)]">
              {caseInfo.positions} {caseInfo.positions === 1 ? "position" : "positions"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Deployment</span>
            <p className="font-medium text-[var(--text-primary)]">
              {caseInfo.deploymentModel}, {caseInfo.location}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Duration</span>
            <p className="font-medium text-[var(--text-primary)]">
              {caseInfo.durationMonths} months
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Expected start</span>
            <p className="font-medium text-[var(--text-primary)]">
              {formatSourcingDate(caseInfo.expectedStart)}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Owner</span>
            <p className="font-medium text-[var(--text-primary)]">
              {caseInfo.owner.displayName}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[var(--text-muted)]">Opened</span>
            <p className="font-medium text-[var(--text-primary)]">
              {formatSourcingDate(caseInfo.openedAt)} {caseInfo.daysOpen != null ? `(${caseInfo.daysOpen}d open)` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setActiveTab("vendors")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all min-h-[44px] ${
            activeTab === "vendors"
              ? "border-[var(--primary-dark)] text-[var(--primary-dark)] font-semibold"
              : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Users className="size-4" />
          <span>Vendors</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)]">
            {board.length}
          </span>
        </button>

        {permissions.canViewCvs && (
          <button
            type="button"
            onClick={() => setActiveTab("cvs")}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all min-h-[44px] ${
              activeTab === "cvs"
                ? "border-[var(--primary-dark)] text-[var(--primary-dark)] font-semibold"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <FileText className="size-4" />
            <span>CVs</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)]">
              {board.reduce((acc, b) => acc + b.cvActive, 0)}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab("activity")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all min-h-[44px] ${
            activeTab === "activity"
              ? "border-[var(--primary-dark)] text-[var(--primary-dark)] font-semibold"
              : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <History className="size-4" />
          <span>Activity</span>
        </button>
      </div>

      {/* Vendors Tab Content */}
      {activeTab === "vendors" && (
        <div className="space-y-6">
          {/* Actions Row */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div></div>
            <div className="flex items-center gap-2 flex-wrap">
              {permissions.canInvite && (
                <Button
                  onClick={() => setInviteDialogOpen(true)}
                  className="min-h-[44px] px-5 bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90 text-sm font-medium"
                >
                  Invite vendors
                </Button>
              )}
              {permissions.canExtend && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setTargetExtendInvitationId(null);
                    setExtendDialogOpen(true);
                  }}
                  className="min-h-[44px] px-4 text-sm font-medium border-[var(--border)]"
                >
                  Extend deadlines
                </Button>
              )}
              {permissions.canNewBatch && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setPreselectedBatchVendorId(null);
                    setNewBatchDialogOpen(true);
                  }}
                  className="min-h-[44px] px-4 text-sm font-medium border-[var(--border)]"
                >
                  Ask for another batch
                </Button>
              )}
              {permissions.canClose && (
                <Button
                  variant="outline"
                  onClick={() => setCloseDialogOpen(true)}
                  className="min-h-[44px] px-4 text-sm font-medium border-[var(--border)] text-[var(--danger)] hover:bg-[var(--danger)]/5"
                >
                  Close collection
                </Button>
              )}
            </div>
          </div>

          {/* Collection Board Table */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-[var(--surface-2)]/60">
                  <TableRow className="border-b border-[var(--border)] hover:bg-transparent">
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      Vendor
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      Batch
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      Answer
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      CV slots
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      Deadline
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                      Last activity
                    </TableHead>
                    <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {board.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-sm text-[var(--text-secondary)]">
                        No vendors invited yet. Click &quot;Invite vendors&quot; to begin sourcing profiles.
                      </TableCell>
                    </TableRow>
                  ) : (
                    board.map((row) => {
                      return (
                        <TableRow
                          key={row.invitationId}
                          className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                        >
                          {/* Vendor */}
                          <TableCell className="py-3.5 px-4">
                            <span className="font-medium text-sm text-[var(--text-primary)] block">
                              {row.vendor.name}
                            </span>
                            <span className="text-xs text-[var(--text-muted)]">
                              {row.vendor.code}
                            </span>
                          </TableCell>

                          {/* Batch */}
                          <TableCell className="py-3.5 px-4 text-xs font-medium text-[var(--text-secondary)]">
                            Batch {row.batchNo}
                          </TableCell>

                          {/* Answer Chip with words */}
                          <TableCell className="py-3.5 px-4">
                            {row.status === "ACCEPTED" ? (
                              <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 font-medium text-xs py-0.5 px-2">
                                Accepted
                              </Badge>
                            ) : row.status === "INVITED" ? (
                              <Badge className="bg-[var(--warning)]/10 text-[var(--warning)] border border-[var(--warning)]/30 font-medium text-xs py-0.5 px-2">
                                No answer yet
                              </Badge>
                            ) : row.status === "DECLINED" ? (
                              <Badge className="bg-[var(--danger)]/10 text-[var(--danger)] border border-[var(--danger)]/30 font-medium text-xs py-0.5 px-2">
                                Declined {row.declineReason ? `(${row.declineReason})` : ""}
                              </Badge>
                            ) : row.status === "EXPIRED" ? (
                              <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
                                Expired
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
                                Closed
                              </Badge>
                            )}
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
                          <TableCell className="py-3.5 px-4">
                            <span className="text-sm font-medium text-[var(--text-primary)] block">
                              {row.deadlineText}
                            </span>
                            <span className="text-xs text-[var(--text-muted)]">
                              {formatSourcingDate(row.deadlineAt)}
                            </span>
                          </TableCell>

                          {/* Last Activity */}
                          <TableCell className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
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
          </div>

          {/* Duplicates Panel (Rule 3 & M1: No vendor shown) */}
          {duplicates && duplicates.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 text-[var(--warning)]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {duplicates.length} possible duplicate{duplicates.length === 1 ? "" : "s"}
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Pairs of candidate profiles flagged with identical contact or identification details.
              </p>
              <div className="space-y-2 pt-1">
                {duplicates.map((dup, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-lg border border-[var(--border)]/70 bg-[var(--surface-2)]/40 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-[var(--text-primary)]">
                      {dup.candidateRef} and {dup.duplicateOfRef}: {dup.basisText}
                    </span>
                    <Badge variant="outline" className="border-[var(--border)] text-[var(--text-secondary)] text-[11px]">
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
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Case audit trail
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              {eventsData?.total || 0} event{eventsData?.total === 1 ? "" : "s"} recorded
            </span>
          </div>

          {eventsLoading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Loading audit events...
            </div>
          ) : !eventsData || eventsData.items.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              No audit events recorded for this case yet.
            </div>
          ) : (
            <div className="space-y-3">
              {eventsData.items.map((ev: SourcingEvent, idx: number) => {
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg border border-[var(--border)]/60 bg-[var(--surface-2)]/30 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-secondary)]">
                        {ev.actor.displayName}{" "}
                        <span className="font-normal text-[var(--text-muted)]">
                          ({ev.actor.type.toLowerCase()})
                        </span>
                      </span>
                      <span>{formatSourcingDateTime(ev.at)}</span>
                    </div>
                    <p className="text-sm text-[var(--text-primary)] font-normal">
                      {ev.text}
                    </p>
                  </div>
                );
              })}

              {/* Event Pagination */}
              {eventsData.total > eventsPageSize && (
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
                  <span>
                    Page {eventsPage} of {Math.ceil(eventsData.total / eventsPageSize)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventsPage((p) => Math.max(p - 1, 1))}
                      disabled={eventsPage <= 1 || eventsLoading}
                      className="min-h-[36px] text-xs"
                    >
                      <ChevronLeft className="size-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEventsPage((p) => p + 1)}
                      disabled={eventsPage * eventsPageSize >= eventsData.total || eventsLoading}
                      className="min-h-[36px] text-xs"
                    >
                      Next
                      <ChevronRight className="size-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* CVs Tab Content (S5) */}
      {activeTab === "cvs" && permissions.canViewCvs && (
        <div className="space-y-6">
          <SourcingCvsTab caseId={caseInfo.caseId} />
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
        <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            Loading sourcing case...
          </div>
        </div>
      }
    >
      <SourcingCaseDetailContent {...props} />
    </React.Suspense>
  );
}
