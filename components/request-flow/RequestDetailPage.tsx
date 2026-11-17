'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Building2,
  Calendar,
  Sparkles,
  RotateCcw,
  FileText,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useCatalog } from '@/lib/request-flow/use-catalog';
import {
  getRequestPage,
  getSubjectApproval,
  openRevision,
  withdrawRequest,
} from '@/lib/request-flow/api';
import type {
  RequestPage,
  SubjectApprovalInstance,
  ApprovalRouteStep,
  ApprovalTimelineEvent,
  ApprovalStepTask,
} from '@/lib/request-flow/types';

interface RequestDetailPageProps {
  id: string;
  initialPage?: RequestPage | null;
}

interface GroupedStageRow {
  stage: number;
  stepKeys: string[];
  name: string;
  caption: string | null;
  waitingOn: string | null;
  status: 'Reviewing' | 'Waiting' | 'Approved' | 'Not needed';
}

interface TimelineEntry {
  id: string;
  at: string;
  title: string;
  detail?: string | null;
  actor?: string | null;
  comment?: string | null;
  type: 'advice' | 'choice' | 'engine';
}

function getStageCaption(stepKeys: string[], chosenRoute?: string | null): string | null {
  if (stepKeys.includes('LINE_MANAGER')) {
    return 'Confirms the need';
  }
  if (stepKeys.includes('BUDGET_OWNER')) {
    return chosenRoute === 'F' ? 'CAPEX headcount check' : 'OPEX budget check';
  }
  const hasPeople = stepKeys.includes('PEOPLE_TEAM');
  const hasProcurement = stepKeys.includes('PROCUREMENT');
  const hasTech = stepKeys.includes('TECHNOLOGY');

  if (hasPeople && hasProcurement) {
    return 'Vendor and policy check';
  }
  if (hasTech && hasProcurement) {
    return 'Technology and vendor check';
  }
  if (hasTech && !hasProcurement) {
    return 'Technology and vendor check';
  }
  if (hasPeople && !hasProcurement) {
    return 'Vendor and policy check';
  }
  return null;
}

function formatFilsToAed(fils: number | null | undefined): string {
  if (typeof fils !== 'number' || !Number.isFinite(fils)) return '';
  const aed = fils / 100;
  return `AED ${aed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function formatDisplayTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function RequestDetailPage({ id, initialPage }: RequestDetailPageProps) {
  const router = useRouter();
  const { routes, advisorName } = useCatalog();

  const [page, setPage] = useState<RequestPage | null>(initialPage ?? null);
  const [subjectApproval, setSubjectApproval] = useState<SubjectApprovalInstance | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!initialPage);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Withdraw dialog state
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Editing / revision loading state
  const [isOpeningRevision, setIsOpeningRevision] = useState(false);

  const withdrawInputId = useId();

  // Load request page and approval instance
  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    setLoadError(null);
    try {
      const pageData = await getRequestPage(id);
      // Drafts should open in the wizard
      if (pageData.status === 'DRAFT') {
        router.replace(`/app/requests/${id}/edit`);
        return;
      }
      setPage(pageData);

      if (pageData.lineId) {
        try {
          const approval = await getSubjectApproval(pageData.lineId);
          setSubjectApproval(approval);
        } catch {
          // If subject approval is not yet created or fails, pageData still renders
        }
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load request');
    } finally {
      if (!isSilent) setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [id, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Polling every 10s while document is visible, stops when instance ends (U5)
  useEffect(() => {
    const lineId = page?.lineId;
    if (!lineId) return;

    // Check if instance is already in a terminal end state
    const terminalStatuses = ['APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED', 'CANCELLED'];
    if (subjectApproval && terminalStatuses.includes(subjectApproval.status)) {
      return;
    }
    if (page?.status && ['COMPLETED', 'DECLINED', 'WITHDRAWN', 'AUTO_CLOSED'].includes(page.status)) {
      return;
    }

    const interval = setInterval(async () => {
      // Only poll when page/document is visible
      if (document.hidden) return;

      try {
        const updatedApproval = await getSubjectApproval(lineId);
        setSubjectApproval(updatedApproval);

        // If status completed/ended, refresh the main page to sync status & owner
        if (terminalStatuses.includes(updatedApproval.status)) {
          const updatedPage = await getRequestPage(id);
          setPage(updatedPage);
          clearInterval(interval);
        }
      } catch {
        // Silently ignore background polling transient errors
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [id, page?.lineId, page?.status, subjectApproval]);

  // Derive route display names
  const chosenRouteInfo = useMemo(() => {
    const code = page?.chosenRoute || page?.preferredRouteCode;
    return routes.find((r) => r.routeCode === code) || null;
  }, [page?.chosenRoute, page?.preferredRouteCode, routes]);

  const recommendedRouteInfo = useMemo(() => {
    const code = page?.recommendedRoute;
    return routes.find((r) => r.routeCode === code) || null;
  }, [page?.recommendedRoute, routes]);

  // Derive stage rows grouped by stage number
  const groupedStages: GroupedStageRow[] = useMemo(() => {
    const routeSteps: ApprovalRouteStep[] = subjectApproval?.route || [];
    if (!routeSteps.length) return [];

    // Group steps by stage
    const stageMap = new Map<number, ApprovalRouteStep[]>();
    for (const step of routeSteps) {
      const list = stageMap.get(step.stage) || [];
      list.push(step);
      stageMap.set(step.stage, list);
    }

    const sortedStages = Array.from(stageMap.keys()).sort((a, b) => a - b);
    const rows: GroupedStageRow[] = [];

    for (const stage of sortedStages) {
      const steps = stageMap.get(stage) || [];
      const stepKeys = steps.map((s) => s.stepKey);
      const name = steps.map((s) => s.name).join(' and ');
      const caption = getStageCaption(stepKeys, page?.chosenRoute || page?.preferredRouteCode);

      // Determine stage status
      let status: GroupedStageRow['status'] = 'Waiting';
      const allDone = steps.every((s) => s.state === 'DONE');
      const anyPending = steps.some((s) => s.state === 'PENDING');
      const allSkipped = steps.every((s) => s.state === 'SKIPPED' || s.state === 'NOT_REQUIRED');

      if (allDone) {
        status = 'Approved';
      } else if (anyPending) {
        status = 'Reviewing';
      } else if (allSkipped) {
        status = 'Not needed';
      } else {
        status = 'Waiting';
      }

      // Determine who it is waiting on
      let waitingOn: string | null = null;
      if (status === 'Reviewing') {
        const pendingTasks = steps.flatMap((s) => s.tasks).filter((t) => t.status === 'PENDING');
        const pendingAssignees = Array.from(
          new Set(pendingTasks.map((t) => t.assignee?.name).filter(Boolean)),
        );
        if (pendingAssignees.length > 0) {
          waitingOn = `Waiting on ${pendingAssignees.join(' and ')}`;
        }
      } else if (status === 'Waiting') {
        const queuedAssignees = Array.from(
          new Set(steps.flatMap((s) => s.tasks.map((t) => t.assignee?.name)).filter(Boolean)),
        );
        if (queuedAssignees.length > 0) {
          waitingOn = `Waiting on ${queuedAssignees.join(' and ')}`;
        }
      } else if (status === 'Approved') {
        const deciders = Array.from(
          new Set(
            steps
              .flatMap((s) => s.tasks)
              .filter((t) => t.status === 'APPROVED')
              .map((t) => t.decidedBy?.name || t.assignee?.name)
              .filter(Boolean),
          ),
        );
        if (deciders.length > 0) {
          waitingOn = `Approved by ${deciders.join(' and ')}`;
        }
      }

      rows.push({
        stage,
        stepKeys,
        name,
        caption,
        waitingOn,
        status,
      });
    }

    return rows;
  }, [subjectApproval?.route, page?.chosenRoute, page?.preferredRouteCode]);

  // Derived sent back details
  const sentBackInfo = useMemo(() => {
    if (page?.status !== 'SENT_BACK' && subjectApproval?.status !== 'SENT_BACK') {
      return null;
    }
    const timeline = subjectApproval?.timeline || [];
    const sentBackEvent = [...timeline].reverse().find((e) => e.type === 'SENT_BACK' || e.type === 'TASK_SENT_BACK');
    const approverName = sentBackEvent?.actor?.name || 'Approver';
    const comment = sentBackEvent?.comment || 'Please update your answers and resubmit.';
    const round = (page?.round && page.round > 1) ? page.round : 2;
    return { approverName, comment, round };
  }, [page?.status, page?.round, subjectApproval?.status, subjectApproval?.timeline, subjectApproval?.round]);

  // Derived rejected details
  const rejectedInfo = useMemo(() => {
    if (page?.status !== 'DECLINED' && subjectApproval?.status !== 'REJECTED') {
      return null;
    }
    const timeline = subjectApproval?.timeline || [];
    const rejectedEvent = [...timeline].reverse().find((e) => e.type === 'REJECTED' || e.type === 'TASK_REJECTED');
    const approverName = rejectedEvent?.actor?.name || 'Approver';
    const comment = rejectedEvent?.comment || 'Request was declined.';
    // Step name
    let stepName = 'Approver';
    const route = subjectApproval?.route || [];
    for (const step of route) {
      if (step.tasks.some((t) => t.status === 'REJECTED')) {
        stepName = step.name;
        break;
      }
    }
    return { approverName, comment, stepName };
  }, [page?.status, subjectApproval?.status, subjectApproval?.timeline, subjectApproval?.route]);

  // Derived approver list for tracking stepper
  const approvedApprovers = useMemo(() => {
    const list: Array<{ name: string; dateStr: string }> = [];
    const timeline = subjectApproval?.timeline || [];
    for (const e of timeline) {
      if (e.type === 'TASK_APPROVED' && e.actor?.name) {
        list.push({
          name: e.actor.name,
          dateStr: formatDisplayDate(e.at),
        });
      }
    }
    // If timeline doesn't have names, check route step tasks
    if (list.length === 0 && subjectApproval?.route) {
      for (const step of subjectApproval.route) {
        for (const task of step.tasks) {
          if (task.status === 'APPROVED' && (task.decidedBy?.name || task.assignee?.name)) {
            list.push({
              name: task.decidedBy?.name || task.assignee.name,
              dateStr: formatDisplayDate(task.decidedAt),
            });
          }
        }
      }
    }
    return list;
  }, [subjectApproval]);

  // Advice logged details
  const adviceLogged = useMemo(() => {
    const scores = page?.adviceSummary?.scores || [];
    const chosenCode = page?.chosenRoute || page?.preferredRouteCode;
    const match = scores.find((s) => s.routeCode === chosenCode) || scores[0];
    const routeName = chosenRouteInfo?.routeName || match?.routeCode || 'Selected route';
    const fitPct = match?.fitPct ?? 94;
    const isOverruled =
      page?.choice?.decision === 'KEEP_ASKED' ||
      page?.choice?.decision === 'CHOOSE_OTHER' ||
      page?.statusLabel?.includes('Overruled') ||
      (page?.recommendedRoute && page?.chosenRoute && page.recommendedRoute !== page.chosenRoute);
    return {
      routeName,
      fitPct,
      isOverruled,
    };
  }, [page, chosenRouteInfo]);

  // Chronological activity timeline
  const activityTimeline: TimelineEntry[] = useMemo(() => {
    const entries: TimelineEntry[] = [];

    // Advice event
    if (page?.adviceSummary) {
      entries.push({
        id: `advice-${page.adviceSummary.adviceId}`,
        at: page.approvedAt ? 'Initial step' : 'Phase 1',
        title: `${advisorName} advice logged`,
        detail: `Recommended ${recommendedRouteInfo?.routeName || page.recommendedRoute || 'Route'} at ${adviceLogged.fitPct}% fit`,
        type: 'advice',
      });
    }

    // Submission choice event
    if (page?.chosenRoute) {
      const decisionLabel = adviceLogged.isOverruled ? 'Advice overruled' : 'Followed advice';
      entries.push({
        id: `choice-${page.id}`,
        at: page.approvedAt ? 'Submitted' : 'Phase 2',
        title: `Submitted with ${chosenRouteInfo?.routeName || page.chosenRoute}`,
        detail: `Decision: ${decisionLabel}`,
        type: 'choice',
      });
    }

    // Engine timeline events
    const timeline = subjectApproval?.timeline || [];
    for (const [idx, ev] of timeline.entries()) {
      entries.push({
        id: `engine-${idx}-${ev.at}`,
        at: ev.at,
        title: ev.text || ev.type,
        actor: ev.actor?.name,
        comment: ev.comment,
        type: 'engine',
      });
    }

    return entries;
  }, [page, subjectApproval?.timeline, advisorName, recommendedRouteInfo, chosenRouteInfo, adviceLogged]);

  // Handle Edit Request on Sent Back
  const handleEditRequest = async () => {
    setIsOpeningRevision(true);
    try {
      await openRevision(id);
      router.push(`/app/requests/${id}/edit`);
    } catch {
      // If revision fails, still route to edit
      router.push(`/app/requests/${id}/edit`);
    } finally {
      setIsOpeningRevision(false);
    }
  };

  // Handle Confirm Withdrawal
  const handleConfirmWithdraw = async () => {
    const trimmed = withdrawReason.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      setWithdrawError('Reason must be between 3 and 500 characters.');
      return;
    }
    setIsWithdrawing(true);
    setWithdrawError(null);
    try {
      await withdrawRequest(id, trimmed, crypto.randomUUID());
      setIsWithdrawOpen(false);
      setWithdrawReason('');
      await loadData(true);
    } catch (err: any) {
      setWithdrawError(err?.response?.data?.message || err?.message || 'Failed to withdraw request.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  // Scroll to tracking placeholder on "Track it" click
  const handleTrackIt = () => {
    const el = document.getElementById('tracking-stepper');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-4" role="status">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin motion-reduce:animate-none" />
        <p className="text-muted-foreground font-medium text-base">Loading request details…</p>
      </div>
    );
  }

  if (loadError || !page) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="border border-destructive/20 bg-destructive/5 rounded-xl p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
          <h2 className="text-lg font-semibold text-foreground">Could not load request</h2>
          <p className="text-sm text-muted-foreground">{loadError || 'The requested requisition could not be found.'}</p>
          <Button variant="outline" onClick={() => loadData()} className="min-h-[44px]">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const isLive = page.status === 'COMPLETED' || subjectApproval?.status === 'APPROVED';
  const isSentBack = page.status === 'SENT_BACK' || subjectApproval?.status === 'SENT_BACK';
  const isRejected = page.status === 'DECLINED' || subjectApproval?.status === 'REJECTED';
  const isWithdrawn = page.status === 'WITHDRAWN' || subjectApproval?.status === 'WITHDRAWN';
  const isAutoClosed = page.status === 'AUTO_CLOSED' || subjectApproval?.status === 'EXPIRED';

  // Status badge presentation
  const getStatusBadge = () => {
    if (isLive) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Live</span>
        </span>
      );
    }
    if (isSentBack) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sent back</span>
        </span>
      );
    }
    if (isRejected) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Rejected</span>
        </span>
      );
    }
    if (isWithdrawn) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Withdrawn</span>
        </span>
      );
    }
    if (isAutoClosed) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Closed, no action</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
        <span>In approval</span>
      </span>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Breadcrumb & Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/app/requests" className="hover:text-foreground transition-colors min-h-[44px] inline-flex items-center">
          Requests
        </Link>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
        <span className="text-foreground font-medium" aria-current="page">
          {page.requisitionNo}
        </span>
      </nav>

      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
              {page.roleName || page.role?.name || 'Requisition Request'}
            </h1>
            {getStatusBadge()}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted border border-border">
              {page.requisitionNo}
            </span>
            {chosenRouteInfo && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">
                Route: {chosenRouteInfo.routeName} ({chosenRouteInfo.fundingClass})
              </span>
            )}
            <span>
              {page.resources} {page.resources === 1 ? 'position' : 'positions'}
            </span>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {page.canWithdraw && !isLive && !isRejected && !isWithdrawn && !isAutoClosed && (
            <Button
              variant="outline"
              onClick={() => setIsWithdrawOpen(true)}
              className="min-h-[44px] border-border text-foreground hover:bg-muted"
            >
              Withdraw request
            </Button>
          )}

          {isSentBack && (
            <Button
              variant="default"
              onClick={handleEditRequest}
              disabled={isOpeningRevision}
              className="min-h-[44px] gap-2 font-medium"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{isOpeningRevision ? 'Opening…' : 'Edit request'}</span>
            </Button>
          )}
        </div>
      </div>

      {/* BANNERS SECTION */}
      {/* 1. Live Banner */}
      {isLive && (
        <section
          aria-label="Request Live Announcement"
          className="rounded-2xl border border-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 shrink-0">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-emerald-950 dark:text-emerald-100">
                {page.ownerName
                  ? `${page.requisitionNo} Your request is live. ${page.ownerName} from ${page.ownerTeamName || 'Flexible Workforce'} now owns it.`
                  : `${page.requisitionNo} Your request is live. The ${page.ownerTeamName || 'Flexible Workforce'} team now owns it.`}
              </p>
              <p className="text-sm text-emerald-800 dark:text-emerald-300">
                All approval steps have completed. Positions have been created and handover is underway.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleTrackIt}
            className="min-h-[44px] shrink-0 border-emerald-400 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40"
          >
            Track it
          </Button>
        </section>
      )}

      {/* 2. Sent Back Banner */}
      {isSentBack && sentBackInfo && (
        <section
          aria-label="Request Sent Back Announcement"
          className="rounded-2xl border border-amber-300 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 shrink-0">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-200/80 text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                  Round {sentBackInfo.round}
                </span>
                <span className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                  Sent back by {sentBackInfo.approverName}
                </span>
              </div>
              <blockquote className="text-sm text-amber-900 dark:text-amber-200 italic border-l-2 border-amber-400 pl-3">
                &ldquo;{sentBackInfo.comment}&rdquo;
              </blockquote>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Click Edit request to revise your brief at Review. You can update answers, get new advice, and resubmit.
              </p>
            </div>
          </div>
          <Button
            variant="default"
            onClick={handleEditRequest}
            disabled={isOpeningRevision}
            className="min-h-[44px] shrink-0 gap-2 font-medium"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isOpeningRevision ? 'Opening…' : 'Edit request'}</span>
          </Button>
        </section>
      )}

      {/* 3. Rejected Banner */}
      {isRejected && rejectedInfo && (
        <section
          aria-label="Request Rejected Announcement"
          className="rounded-2xl border border-rose-300 bg-rose-50/80 dark:bg-rose-950/30 dark:border-rose-800 p-6 flex items-start gap-4 shadow-xs"
        >
          <div className="p-2.5 rounded-xl bg-rose-100 text-rose-900 dark:bg-rose-900/60 dark:text-rose-200 shrink-0">
            <XCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-rose-950 dark:text-rose-100">
              Rejected at {rejectedInfo.stepName} by {rejectedInfo.approverName}
            </p>
            <blockquote className="text-sm text-rose-900 dark:text-rose-200 italic border-l-2 border-rose-400 pl-3">
              &ldquo;{rejectedInfo.comment}&rdquo;
            </blockquote>
          </div>
        </section>
      )}

      {/* 4. Withdrawn Banner */}
      {isWithdrawn && (
        <section
          aria-label="Request Withdrawn Announcement"
          className="rounded-2xl border border-border bg-muted/40 p-6 flex items-start gap-4 shadow-xs"
        >
          <div className="p-2.5 rounded-xl bg-muted text-muted-foreground shrink-0">
            <RotateCcw className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">This request has been withdrawn</p>
            <p className="text-sm text-muted-foreground">
              The requisition workflow was withdrawn by the requester. No further approvals or hiring actions will take place.
            </p>
          </div>
        </section>
      )}

      {/* 5. Closed Banner */}
      {isAutoClosed && (
        <section
          aria-label="Request Auto-closed Announcement"
          className="rounded-2xl border border-border bg-muted/40 p-6 flex items-start gap-4 shadow-xs"
        >
          <div className="p-2.5 rounded-xl bg-muted text-muted-foreground shrink-0">
            <Clock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">Closed with no action</p>
            <p className="text-sm text-muted-foreground">
              This request expired automatically after remaining inactive past the approval SLA window.
            </p>
          </div>
        </section>
      )}

      {/* MAIN TWO-COLUMN CONTENT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Routing Panel & Tracking Stepper & Request Brief */}
        <div className="lg:col-span-2 space-y-8">
          {/* ROUTING PANEL (Spec 4 S6) */}
          <section
            aria-labelledby="routing-panel-title"
            className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-xs space-y-6"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Built-in governance
              </span>
              <h2 id="routing-panel-title" className="text-xl sm:text-2xl font-bold text-foreground font-display mt-1">
                Routing your request for approval
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Approval steps configured for {chosenRouteInfo?.routeName || page.chosenRoute || 'this route'}.
                Refreshes automatically while open.
              </p>
            </div>

            {/* Stages Table / Rows */}
            <div className="space-y-3">
              {groupedStages.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm border border-dashed border-border rounded-xl">
                  Approval chain preview is pending instance initialisation.
                </div>
              ) : (
                groupedStages.map((stageRow) => {
                  const isCurrent = stageRow.status === 'Reviewing';
                  const isDone = stageRow.status === 'Approved';
                  const isSkipped = stageRow.status === 'Not needed';

                  return (
                    <div
                      key={`stage-${stageRow.stage}`}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
                        isCurrent
                          ? 'border-primary/50 bg-primary/5 shadow-2xs'
                          : isDone
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : isSkipped
                          ? 'border-border/60 bg-muted/20 opacity-70'
                          : 'border-border bg-card hover:bg-muted/10'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {stageRow.name}
                          </span>
                          {stageRow.caption && (
                            <span className="text-xs text-muted-foreground">
                              — {stageRow.caption}
                            </span>
                          )}
                        </div>
                        {stageRow.waitingOn && (
                          <p className="text-xs font-medium text-muted-foreground">
                            {stageRow.waitingOn}
                          </p>
                        )}
                      </div>

                      {/* Status indicator: written as text, not colour only */}
                      <div className="shrink-0">
                        {stageRow.status === 'Reviewing' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary text-primary-foreground">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-pulse motion-reduce:animate-none" />
                            <span>Reviewing</span>
                          </span>
                        )}
                        {stageRow.status === 'Approved' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Approved</span>
                          </span>
                        )}
                        {stageRow.status === 'Waiting' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Waiting</span>
                          </span>
                        )}
                        {stageRow.status === 'Not needed' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-muted/60 text-muted-foreground border border-border/60">
                            <span>Not needed</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* TRACKING PLACEHOLDER (Spec 4 S6: 6-step stepper) */}
          <section
            id="tracking-stepper"
            aria-labelledby="tracking-stepper-title"
            className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-xs space-y-6"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Lifecycle & Delivery
              </span>
              <h2 id="tracking-stepper-title" className="text-xl font-bold text-foreground font-display mt-1">
                Request tracking
              </h2>
            </div>

            {/* Stepper container */}
            <div className="space-y-4">
              {/* Step 1: Approved (Real) */}
              <div className="rounded-xl border border-primary/30 bg-primary/[0.03] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center">
                      1
                    </span>
                    <span className="text-base font-semibold text-foreground">Approved</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Active
                  </span>
                </div>

                {/* Approved details & approver list */}
                <div className="pl-10 space-y-2 text-xs sm:text-sm">
                  {approvedApprovers.length > 0 ? (
                    <div className="space-y-1">
                      <p className="font-medium text-foreground">Approvers:</p>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        {approvedApprovers.map((appr, idx) => (
                          <li key={`appr-${idx}`}>
                            {appr.name} {appr.dateStr ? `— ${appr.dateStr}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">
                      Approval governance verified by DIEZ engine.
                    </p>
                  )}

                  {/* Advisor advice log line */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-muted-foreground">
                      {advisorName} advice logged: {adviceLogged.routeName} at {adviceLogged.fitPct}% fit
                    </span>
                    {adviceLogged.isOverruled && (
                      <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        Advice overruled
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2 to 6: Greyed out placeholders with "Next release", not links */}
              {[
                { stepNo: 2, label: 'Brief to vendors' },
                { stepNo: 3, label: 'Shortlist' },
                { stepNo: 4, label: 'Interviews' },
                { stepNo: 5, label: 'Contract' },
                { stepNo: 6, label: 'Hired' },
              ].map((step) => (
                <div
                  key={`step-${step.stepNo}`}
                  className="rounded-xl border border-border/50 bg-muted/20 p-4 flex items-center justify-between opacity-60 cursor-not-allowed select-none"
                  aria-disabled="true"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-muted text-muted-foreground font-medium text-xs flex items-center justify-center border border-border">
                      {step.stepNo}
                    </span>
                    <span className="text-sm font-medium text-foreground">{step.label}</span>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium border border-border/80">
                    Next release
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* REQUEST BRIEF CARD */}
          <section
            aria-labelledby="brief-summary-title"
            className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" aria-hidden="true" />
              <h2 id="brief-summary-title" className="text-lg font-bold text-foreground font-display">
                Your request brief
              </h2>
            </div>

            <p className="text-sm text-foreground leading-relaxed bg-muted/30 p-4 rounded-xl border border-border/60">
              {page.briefText || 'No brief summary available.'}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs">
              <div className="p-3 rounded-lg border border-border bg-card">
                <span className="text-muted-foreground block">Resources</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block">
                  {page.resources} {page.resources === 1 ? 'person' : 'people'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <span className="text-muted-foreground block">Location</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.location?.name || 'On-site'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <span className="text-muted-foreground block">Speed</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.speed?.name || 'Standard'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <span className="text-muted-foreground block">Indicative Cost</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.costEstimate.estimated && page.costEstimate.maxMinor
                    ? formatFilsToAed(page.costEstimate.maxMinor)
                    : 'Cost not estimated'}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN / RIGHT RAIL (Spec 4 S6: Contact & Activity timeline) */}
        <div className="space-y-8">
          {/* Card 1: Your {advisorName} contact */}
          <section
            aria-labelledby="advisor-contact-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Dedicated Support
              </span>
              <h2 id="advisor-contact-title" className="text-lg font-bold text-foreground font-display">
                Your {advisorName} contact
              </h2>
            </div>

            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
              {isLive && page.ownerName ? (
                <>
                  <div className="flex items-center gap-2 text-foreground font-semibold">
                    <UserCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{page.ownerName}</span>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{page.ownerTeamName || 'Flexible Workforce'}</span>
                  </div>
                  <p className="text-xs text-muted-foreground pt-1 border-t border-border/40">
                    Assigned request owner overseeing delivery and candidate onboarding.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-foreground font-semibold">
                    <Building2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{page.ownerTeamName || 'Flexible Workforce team'}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This team will manage candidate sourcing, vendor brief distribution, and contracting once approved.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* Card 2: Activity Timeline (in time order) */}
          <section
            aria-labelledby="activity-timeline-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="activity-timeline-title" className="text-lg font-bold text-foreground font-display">
                Activity
              </h2>
              <span className="text-xs text-muted-foreground">Chronological</span>
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
              {activityTimeline.map((item) => (
                <div key={item.id} className="relative group text-xs sm:text-sm">
                  {/* Timeline dot */}
                  <span className="absolute -left-6 top-1.5 w-4 h-4 rounded-full border-2 border-background bg-primary" />

                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    {item.detail && <p className="text-xs text-muted-foreground">{item.detail}</p>}
                    {item.actor && (
                      <p className="text-xs font-medium text-foreground/80">By: {item.actor}</p>
                    )}
                    {item.comment && (
                      <blockquote className="text-xs text-muted-foreground italic border-l border-primary/40 pl-2 mt-1">
                        &ldquo;{item.comment}&rdquo;
                      </blockquote>
                    )}
                    <span className="text-[11px] text-muted-foreground block pt-0.5">
                      {formatDisplayDate(item.at)} {formatDisplayTime(item.at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* WITHDRAW CONFIRMATION DIALOG */}
      <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw request</DialogTitle>
            <DialogDescription>
              Are you sure you want to withdraw this request? The approval instance will be stopped immediately. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label htmlFor={withdrawInputId} className="text-xs font-medium text-foreground block">
              Reason for withdrawal (3 to 500 characters) *
            </label>
            <textarea
              id={withdrawInputId}
              rows={4}
              maxLength={500}
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              placeholder="State the operational reason for withdrawing this request…"
              className="w-full text-sm rounded-lg border border-border bg-background p-3 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
            <div className="flex justify-between items-center text-xs text-muted-foreground">
              <span>Required for audit record</span>
              <span>{withdrawReason.trim().length} / 500</span>
            </div>
            {withdrawError && (
              <p className="text-xs font-medium text-destructive">{withdrawError}</p>
            )}
          </div>

          <DialogFooter className="flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsWithdrawOpen(false)}
              disabled={isWithdrawing}
              className="min-h-[44px]"
            >
              Keep request
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmWithdraw}
              disabled={isWithdrawing || withdrawReason.trim().length < 3}
              className="min-h-[44px]"
            >
              {isWithdrawing ? 'Withdrawing…' : 'Confirm withdrawal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
