'use client';

import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  RotateCcw,
  FileText,
  AlertCircle,
  Building2,
  ChevronRight,
  ChevronDown,
  Check,
  DollarSign,
  UserCheck,
  Sparkles,
  ShieldCheck,
  Layers,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { DecisionPanel } from '@/components/approval/DecisionPanel';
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

interface ActivityEvent {
  id: string;
  at: string;
  title: string;
  detail?: string | null;
  actor?: string | null;
  comment?: string | null;
  badge?: string;
  badgeVariant?: 'default' | 'success' | 'warning' | 'muted';
}

function formatFilsToAed(fils: number | null | undefined): string {
  if (typeof fils !== 'number' || !Number.isFinite(fils)) return 'AED 0.00';
  const wholeAed = Math.floor(fils / 100);
  const remainderFils = Math.abs(fils % 100);
  const filsStr = remainderFils.toString().padStart(2, '0');
  return `AED ${wholeAed.toLocaleString('en-US')}.${filsStr}`;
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

function getStageCaption(stepKeys: string[], chosenRoute?: string | null): string | null {
  if (stepKeys.includes('LINE_MANAGER')) {
    return 'Confirms the need';
  }
  if (stepKeys.includes('BUDGET_OWNER')) {
    return chosenRoute === 'F' ? 'CAPEX headcount check' : 'OPEX budget check';
  }
  if (stepKeys.includes('FINANCE')) {
    return 'Finance review and allocation';
  }
  const hasPeople = stepKeys.includes('PEOPLE_TEAM');
  const hasProcurement = stepKeys.includes('PROCUREMENT');
  const hasTech = stepKeys.includes('TECHNOLOGY');

  if (hasPeople && hasProcurement) return 'Vendor and policy check';
  if (hasTech && hasProcurement) return 'Technology and vendor check';
  if (hasTech) return 'Technology check';
  if (hasPeople) return 'HR policy check';
  return null;
}

export function RequestDetailPage({ id, initialPage }: RequestDetailPageProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { routes, advisorName } = useCatalog();

  const [page, setPage] = useState<RequestPage | null>(initialPage ?? null);
  const [subjectApproval, setSubjectApproval] = useState<SubjectApprovalInstance | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!initialPage);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Withdraw dialog state
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Editing / revision loading state
  const [isOpeningRevision, setIsOpeningRevision] = useState(false);

  // Collapsible tracking placeholder
  const [isTrackingExpanded, setIsTrackingExpanded] = useState(true);

  const withdrawInputId = useId();

  // Load request page and approval instance
  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    setLoadError(null);
    try {
      const pageData = await getRequestPage(id);
      // Drafts open in the wizard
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
          // If approval is not yet created, page still renders
        }
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load request');
    } finally {
      if (!isSilent) setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    loadData(Boolean(initialPage));
  }, [loadData, initialPage]);

  // Polling every 10s while document is visible, stops when terminal state reached
  useEffect(() => {
    const lineId = page?.lineId;
    if (!lineId) return;

    const terminalStatuses = ['APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED', 'CANCELLED'];
    if (subjectApproval && terminalStatuses.includes(subjectApproval.status)) {
      return;
    }
    if (page?.status && ['COMPLETED', 'DECLINED', 'WITHDRAWN', 'AUTO_CLOSED'].includes(page.status)) {
      return;
    }

    const interval = setInterval(async () => {
      if (document.hidden) return;
      try {
        const updatedApproval = await getSubjectApproval(lineId);
        setSubjectApproval(updatedApproval);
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
      const name = steps
        .map((s) => (s.stepKey === 'PEOPLE_TEAM' || s.name?.toLowerCase() === 'people team' ? 'HR team' : s.name))
        .join(' and ');
      const caption = getStageCaption(stepKeys, page?.chosenRoute || page?.preferredRouteCode);

      let status: GroupedStageRow['status'] = 'Waiting';
      const allDone = steps.every((s) => s.state === 'DONE');
      const anyPending = steps.some((s) => s.state === 'PENDING' || s.state === 'CURRENT');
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

  // Current stage computation for step count chip
  const stageStats = useMemo(() => {
    if (!groupedStages.length) return { current: 1, total: 3 };
    const currentIndex = groupedStages.findIndex((s) => s.status === 'Reviewing');
    const total = groupedStages.length;
    const current = currentIndex >= 0 ? currentIndex + 1 : total;
    return { current, total };
  }, [groupedStages]);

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
  }, [page?.status, page?.round, subjectApproval?.status, subjectApproval?.timeline]);

  // Derived rejected details
  const rejectedInfo = useMemo(() => {
    if (page?.status !== 'DECLINED' && subjectApproval?.status !== 'REJECTED') {
      return null;
    }
    const timeline = subjectApproval?.timeline || [];
    const rejectedEvent = [...timeline].reverse().find((e) => e.type === 'REJECTED' || e.type === 'TASK_REJECTED');
    const approverName = rejectedEvent?.actor?.name || 'Approver';
    const comment = rejectedEvent?.comment || 'Request was declined.';
    let stepName = 'Approver';
    const route = subjectApproval?.route || [];
    for (const step of route) {
      if (step.tasks.some((t) => t.status === 'REJECTED')) {
        stepName = step.stepKey === 'PEOPLE_TEAM' || step.name?.toLowerCase() === 'people team' ? 'HR team' : step.name;
        break;
      }
    }
    return { approverName, comment, stepName };
  }, [page?.status, subjectApproval?.status, subjectApproval?.timeline, subjectApproval?.route]);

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

  const fallbackAttrs = useMemo(() => {
    if (!page) return undefined;
    return {
      briefText: page.briefText || 'Need text and role details for requested position.',
      needText: page.needText,
      fundingType: page.budget?.fundingType || 'BUDGETED',
      requestedAmountMinor:
        page.budget?.cost?.requestedAmountMinor ?? page.costEstimate?.maxMinor ?? 0,
      additionalBudgetReason: page.budget?.additionalBudgetReason || null,
      route: {
        code: chosenRouteInfo?.routeCode || page.chosenRoute,
        name: chosenRouteInfo?.routeName || page.chosenRoute,
        fundingClass: chosenRouteInfo?.fundingClass || 'OPEX',
        costModel: chosenRouteInfo?.costModel || null,
        startsIn: chosenRouteInfo?.startText || null,
        commitment: chosenRouteInfo?.commitmentText || null,
      },
      diffFunding: false,
      advice: {
        recommendedRoute: page.recommendedRoute || page.chosenRoute || 'F',
        recommendedFit: 94,
        chosenRoute: page.chosenRoute || 'F',
        chosenFit: adviceLogged.fitPct,
        isOverruled: adviceLogged.isOverruled,
        managerNote: page.choice?.reason || null,
      },
      grades: page.budget?.grades || [],
      budgetLines: (page.budget?.lines || []).map((l: any) => ({
        code: l.code || l.budgetLineCode || l.budgetLineId,
        name: l.name || l.budgetLineName || 'Budget Line',
        allocatedMinor: l.allocatedMinor || 0,
        availableMinor: l.availableMinor || 0,
        ownerUserId: l.ownerUserId,
        state: 'RESERVED',
      })),
    };
  }, [page, chosenRouteInfo, adviceLogged]);

  // Activity events (Spec 15.7: includes Reserved AED x on {line}, Released, Locked, plus engine timeline)
  const activityEvents: ActivityEvent[] = useMemo(() => {
    const events: ActivityEvent[] = [];

    // 1. Budget transactions from page.activity
    if (page?.activity && Array.isArray(page.activity)) {
      for (const [idx, item] of page.activity.entries()) {
        events.push({
          id: `budget-act-${idx}-${item.date}`,
          at: item.date,
          title: item.description,
          detail: 'Budget allocation ledger',
          badge: item.type === 'BUDGET_RESERVED' ? 'Reserved' : item.type === 'BUDGET_RELEASED' ? 'Released' : 'Locked',
          badgeVariant: item.type === 'BUDGET_RESERVED' ? 'default' : item.type === 'BUDGET_RELEASED' ? 'muted' : 'success',
        });
      }
    }

    // 2. Engine timeline events
    const timeline = subjectApproval?.timeline || [];
    for (const [idx, ev] of timeline.entries()) {
      events.push({
        id: `engine-${idx}-${ev.at}`,
        at: ev.at,
        title: ev.text || ev.type,
        actor: ev.actor?.name,
        comment: ev.comment,
        badge: 'Governance',
      });
    }

    // 3. Advice and Choice events
    if (page?.chosenRoute) {
      const decisionLabel = adviceLogged.isOverruled ? 'Advice overruled' : 'Followed advice';
      events.push({
        id: `choice-${page.id}`,
        at: page.approvedAt || 'Submission',
        title: `Submitted with ${chosenRouteInfo?.routeName || page.chosenRoute}`,
        detail: `Decision: ${decisionLabel}`,
        badge: 'Requester',
      });
    }

    if (page?.adviceSummary) {
      events.push({
        id: `advice-${page.adviceSummary.adviceId}`,
        at: 'Advice run',
        title: `${advisorName} advice logged`,
        detail: `Recommended ${recommendedRouteInfo?.routeName || page.recommendedRoute || 'Route'} at ${adviceLogged.fitPct}% fit`,
        badge: 'Advisor',
      });
    }

    return events;
  }, [page, subjectApproval?.timeline, advisorName, recommendedRouteInfo, chosenRouteInfo, adviceLogged]);

  // Handle Edit Request on Sent Back
  const handleEditRequest = async () => {
    setIsOpeningRevision(true);
    try {
      await openRevision(id);
      router.push(`/app/requests/${id}/edit`);
    } catch {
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

  const routeOwnerTeam = page.ownerTeamName || chosenRouteInfo?.ownerTeamName || 'Delivery Team';

  const fundingTypeLabel =
    page.budget?.fundingType === 'BUDGETED'
      ? 'Budgeted'
      : page.budget?.fundingType === 'UNALLOCATED'
      ? 'Unallocated'
      : page.budget?.fundingType === 'UNBUDGETED'
      ? 'Unbudgeted'
      : 'Funding unset';

  const requestedAmountMinor =
    page.budget?.cost?.requestedAmountMinor ??
    page.costEstimate?.maxMinor ??
    0;

  // Determine line reservation state in words (Spec 15.7: Reserved, Locked after approval, Released, Not reserved)
  const getLineReservationStatus = (line: any) => {
    if (page.budget?.fundingType === 'UNBUDGETED') return 'Not reserved';
    if (isLive) return 'Locked after approval';
    if (isRejected || isWithdrawn || isAutoClosed) return 'Released';
    if (line.reservedMinor && line.reservedMinor > 0) return 'Reserved';
    if (line.allocatedMinor && line.allocatedMinor > 0) return 'Reserved';
    return 'Reserved';
  };

  const getLineDecisionLabel = (decision?: string | null) => {
    if (decision === 'APPROVED') return 'Approved';
    if (decision === 'REJECTED') return 'Rejected';
    return 'Pending';
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8" data-testid="request-detail-container">
      {/* ============================================================ */}
      {/* 1. BREADCRUMB & HEADER WITH CHIPS (Spec 15.7) */}
      {/* ============================================================ */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/app/requests" className="hover:text-foreground transition-colors min-h-[44px] inline-flex items-center">
          Requests
        </Link>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
        <span className="text-foreground font-medium" aria-current="page">
          {page.requisitionNo}
        </span>
      </nav>

      {/* Header Container */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
              {page.roleName || page.role?.name || 'Requisition Request'}
            </h1>
            <span className="text-sm font-semibold text-muted-foreground">
              · {page.resources} {page.resources === 1 ? 'position' : 'positions'}
            </span>
          </div>

          {/* Chips per Spec 15.7: status with step count, route, advice fit, funding type */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Status with step count chip */}
            <span
              data-testid="chip-status"
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border ${
                isLive
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                  : isSentBack
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                  : isRejected
                  ? 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                  : isWithdrawn || isAutoClosed
                  ? 'bg-muted text-muted-foreground border-border'
                  : 'bg-primary/10 text-primary border-primary/20'
              }`}
            >
              {isLive ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Live</span>
                </>
              ) : isSentBack ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sent back</span>
                </>
              ) : isRejected ? (
                <>
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Rejected</span>
                </>
              ) : isWithdrawn ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Withdrawn</span>
                </>
              ) : isAutoClosed ? (
                <>
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Closed, no action</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>In approval · Step {stageStats.current} of {stageStats.total}</span>
                </>
              )}
            </span>

            {/* Route chip */}
            <span
              data-testid="chip-route"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary/15 text-foreground font-medium border border-border"
            >
              Route: <strong>{chosenRouteInfo?.routeName || page.chosenRoute || 'Standard'}</strong>
            </span>

            {/* Advice followed or overruled chip with fit % */}
            <span
              data-testid="chip-advice-fit"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium border ${
                adviceLogged.isOverruled
                  ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                  : 'bg-primary/10 text-primary border-primary/20'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {adviceLogged.isOverruled ? 'Overruled advice' : 'Followed advice'} ({adviceLogged.fitPct}%)
              </span>
            </span>

            {/* Funding type chip */}
            <span
              data-testid="chip-funding-type"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted text-muted-foreground font-medium border border-border"
            >
              <DollarSign className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Funding: <strong>{fundingTypeLabel}</strong></span>
            </span>
          </div>
        </div>

        {/* Header Action Buttons: Withdraw & Edit */}
        <div className="flex flex-wrap items-center gap-3">
          {page.canWithdraw && !isLive && !isRejected && !isWithdrawn && !isAutoClosed && (
            <Button
              variant="outline"
              data-testid="withdraw-request-button"
              onClick={() => setIsWithdrawOpen(true)}
              className="min-h-[44px] border-border text-foreground hover:bg-muted"
            >
              Withdraw request
            </Button>
          )}

          {isSentBack && (
            <Button
              variant="default"
              data-testid="edit-request-button"
              onClick={handleEditRequest}
              disabled={isOpeningRevision}
              className="min-h-[44px] gap-2 font-medium"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{isOpeningRevision ? 'Opening…' : 'Edit request'}</span>
            </Button>
          )}
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. BANNERS SECTION (Live, Sent back, Rejected, Withdrawn) */}
      {/* ============================================================ */}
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
                  ? `${page.requisitionNo} Your request is live. ${page.ownerName} from ${routeOwnerTeam} now owns it.`
                  : `${page.requisitionNo} Your request is live. The ${routeOwnerTeam} team now owns it.`}
              </p>
              <p className="text-sm text-emerald-800 dark:text-emerald-300">
                All approval steps have completed. Positions have been created and handover is underway.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => setIsTrackingExpanded(true)}
            className="min-h-[44px] shrink-0 border-emerald-400 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40"
          >
            Track it
          </Button>
        </section>
      )}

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
              The requisition workflow was withdrawn by the requester. Reserved funds have been released.
            </p>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 3. ROW OF APPROVAL STAGES (Spec 15.7) */}
      {/* ============================================================ */}
      <section
        data-testid="approval-stages-row"
        aria-label="Approval Stages"
        className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-foreground">Approval Stages</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Stage {stageStats.current} of {stageStats.total} · Refreshes automatically
          </span>
        </div>

        {groupedStages.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
            Approval stage preview is pending instance initialization.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {groupedStages.map((stageRow) => {
              const isCurrent = stageRow.status === 'Reviewing';
              const isDone = stageRow.status === 'Approved';
              const isSkipped = stageRow.status === 'Not needed';

              return (
                <div
                  key={`stage-${stageRow.stage}`}
                  data-testid={`stage-item-${stageRow.stage}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`rounded-xl border p-4 space-y-2 flex flex-col justify-between transition-all ${
                    isCurrent
                      ? 'border-primary bg-primary/5 ring-1 ring-primary shadow-xs'
                      : isDone
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : isSkipped
                      ? 'border-border/60 bg-muted/20 opacity-60'
                      : 'border-border bg-card hover:bg-muted/10'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Stage {stageRow.stage}
                      </span>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-foreground">
                          Reviewing
                        </span>
                      )}
                      {isDone && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Approved
                        </span>
                      )}
                      {!isCurrent && !isDone && !isSkipped && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground">
                          Waiting
                        </span>
                      )}
                      {isSkipped && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground">
                          Not needed
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-foreground line-clamp-1">
                      {stageRow.name}
                    </p>
                    {stageRow.caption && (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {stageRow.caption}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/40 text-xs">
                    {stageRow.waitingOn ? (
                      <span className="text-muted-foreground block truncate">
                        {stageRow.waitingOn}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/70 block">
                        {stageRow.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live final stage representation */}
            <div
              data-testid="stage-item-live"
              className={`rounded-xl border p-4 space-y-2 flex flex-col justify-between ${
                isLive
                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 shadow-xs'
                  : 'border-border/60 bg-muted/20 opacity-60'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Final
                  </span>
                  {isLive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-foreground">
                  Live
                </p>
                <p className="text-xs text-muted-foreground">
                  Handover to {routeOwnerTeam}
                </p>
              </div>

              <div className="pt-2 border-t border-border/40 text-xs text-muted-foreground">
                {isLive ? 'Approved and locked' : 'Awaiting all approvals'}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Approver Decision Panel when viewer has an actionable pending task */}
      {subjectApproval?.myTask && (
        <section data-testid="approver-decision-panel" className="mb-6">
          <DecisionPanel
            myTask={subjectApproval.myTask}
            summary={subjectApproval.summary as any}
            attributes={subjectApproval.summary?.attributes || fallbackAttrs}
            currentUserId={user?.userId}
            currentStepKey={
              subjectApproval.route.find(
                (r) =>
                  r.state === 'PENDING' ||
                  r.state === 'CURRENT' ||
                  r.tasks.some((t) => t.status === 'PENDING'),
              )?.stepKey
            }
            stepName={
              (() => {
                const step = subjectApproval.route.find(
                  (r) =>
                    r.state === 'PENDING' ||
                    r.state === 'CURRENT' ||
                    r.tasks.some((t) => t.status === 'PENDING'),
                );
                if (!step) return undefined;
                return step.stepKey === 'PEOPLE_TEAM' || step.name?.toLowerCase() === 'people team' ? 'HR team' : step.name;
              })()
            }
            onDecisionComplete={() => {
              window.location.reload();
            }}
          />
        </section>
      )}

      {/* ============================================================ */}
      {/* 4. MAIN TWO-COLUMN CONTENT GRID (Spec 15.7) */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Brief, Budget, Other Answers */}
        <div className="lg:col-span-2 space-y-8">
          {/* A. BRIEF CARD */}
          <section
            data-testid="request-brief-card"
            aria-labelledby="brief-card-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" aria-hidden="true" />
                <h2 id="brief-card-title" className="text-base font-bold text-foreground">
                  Request Brief
                </h2>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Requisition #{page.requisitionNo}
              </span>
            </div>

            <p className="text-sm text-foreground leading-relaxed bg-muted/30 p-4 rounded-xl border border-border/60">
              {page.briefText || 'No brief summary available.'}
            </p>

            {page.needText && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Manager&apos;s Words
                </span>
                <p className="text-xs text-muted-foreground italic border-l-2 border-primary/40 pl-3">
                  &ldquo;{page.needText}&rdquo;
                </p>
              </div>
            )}
          </section>

          {/* B. BUDGET CARD (Spec 15.7: Lines with owner, requested amount, reserved/released, decision, grades table) */}
          <section
            data-testid="request-budget-card"
            aria-labelledby="budget-card-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary" aria-hidden="true" />
                <div>
                  <h2 id="budget-card-title" className="text-base font-bold text-foreground">
                    Budget & Coverage
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Funding classification: <strong>{fundingTypeLabel}</strong>
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-muted-foreground block">Requested amount</span>
                <span
                  data-testid="request-budget-amount"
                  className="text-lg font-bold text-primary font-mono"
                >
                  {formatFilsToAed(requestedAmountMinor)}
                </span>
              </div>
            </div>

            {/* Unbudgeted Reason Alert if UNBUDGETED */}
            {page.budget?.fundingType === 'UNBUDGETED' && (
              <div
                data-testid="request-unbudgeted-reason"
                className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-2"
              >
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 text-xs font-bold uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Unbudgeted Requisition Reason</span>
                </div>
                <p className="text-sm text-amber-950 dark:text-amber-100 font-medium">
                  {page.budget.additionalBudgetReason || 'No operational justification recorded.'}
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  This request routes directly to Finance for budget allocation approval rather than standard cost-center owners.
                </p>
              </div>
            )}

            {/* Grades Table */}
            {page.budget?.grades && page.budget.grades.length > 0 && (
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Designated Grades & Headcount
                </span>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table
                    data-testid="request-grades-table"
                    className="w-full text-left text-xs text-foreground"
                  >
                    <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="p-3">Grade</th>
                        <th scope="col" className="p-3">Positions</th>
                        <th scope="col" className="p-3">Salary Range (Monthly)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {page.budget.grades.map((grade) => (
                        <tr key={grade.gradeId} className="hover:bg-muted/20">
                          <td className="p-3 font-semibold text-foreground">
                            {grade.code} — {grade.name}
                          </td>
                          <td className="p-3 font-mono">
                            {grade.resources} {grade.resources === 1 ? 'person' : 'people'}
                          </td>
                          <td className="p-3 font-mono text-muted-foreground">
                            {formatFilsToAed(grade.salaryMinMinor)} – {formatFilsToAed(grade.salaryMaxMinor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Budget Lines Table */}
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                Selected Budget Lines
              </span>

              {(!page.budget?.lines || page.budget.lines.length === 0) ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  {page.budget?.fundingType === 'UNBUDGETED'
                    ? 'No budget lines allocated (Unbudgeted request awaiting Finance allocation).'
                    : 'No budget lines attached.'}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table
                    data-testid="request-budget-lines-table"
                    className="w-full text-left text-xs text-foreground"
                  >
                    <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="p-3">Budget Line</th>
                        <th scope="col" className="p-3">Cost Center Owner</th>
                        <th scope="col" className="p-3">Amount</th>
                        <th scope="col" className="p-3">Reservation State</th>
                        <th scope="col" className="p-3">Owner Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {page.budget.lines.map((line) => {
                        const reservationState = getLineReservationStatus(line);
                        const decisionLabel = getLineDecisionLabel(line.decision);

                        return (
                          <tr key={line.budgetLineId} data-testid={`budget-line-row-${line.code}`} className="hover:bg-muted/20">
                            <td className="p-3">
                              <span className="font-semibold text-foreground block">{line.code}</span>
                              <span className="text-[11px] text-muted-foreground block">{line.name}</span>
                            </td>
                            <td className="p-3 font-medium text-foreground">
                              {line.ownerName || 'Finance'}
                            </td>
                            <td className="p-3 font-mono font-semibold text-foreground" data-testid="line-amount">
                              {formatFilsToAed(line.allocatedMinor || line.reservedMinor || 0)}
                            </td>
                            <td className="p-3" data-testid="line-reservation-status">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  reservationState === 'Locked after approval'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : reservationState === 'Reserved'
                                    ? 'bg-primary/10 text-primary'
                                    : reservationState === 'Released'
                                    ? 'bg-muted text-muted-foreground'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {reservationState}
                              </span>
                            </td>
                            <td className="p-3" data-testid="line-owner-decision">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  decisionLabel === 'Approved'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : decisionLabel === 'Rejected'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {decisionLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* C. OTHER ANSWERS (Work, Where & When) */}
          <section
            data-testid="request-other-answers"
            aria-labelledby="other-answers-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
              <h2 id="other-answers-title" className="text-base font-bold text-foreground">
                Operational Details
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Work Type</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.workType?.name || 'Standard'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Location</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.location?.name || 'On-site'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Grade Level</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.level?.name || 'Professional'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Speed</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.speed?.name || 'Standard'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Hours</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.hours?.name || 'Standard full-time'}
                </span>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <span className="text-muted-foreground block">Duration</span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {page.answers.duration?.name || '1-3 months'}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Dedicated Support & Activity Timeline */}
        <div className="space-y-8">
          {/* Card 1: Your Contact */}
          <section
            data-testid="request-contact-card"
            aria-labelledby="contact-card-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Dedicated Support
              </span>
              <h2 id="contact-card-title" className="text-base font-bold text-foreground">
                Your {advisorName} contact
              </h2>
            </div>

            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
              {isLive && page.ownerName ? (
                <>
                  <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                    <UserCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{page.ownerName}</span>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>{routeOwnerTeam}</span>
                  </div>
                  <p className="text-xs text-muted-foreground pt-1 border-t border-border/40">
                    Assigned delivery owner overseeing candidate sourcing and contracting.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-foreground font-semibold text-sm">
                    <Building2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{routeOwnerTeam}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This dedicated team manages vendor brief distribution, candidate screening, and onboarding upon approval.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* Card 2: Activity List (Spec 15.7: includes Reserved AED x on {line}, Released, etc.) */}
          <section
            data-testid="request-activity-list"
            aria-labelledby="activity-title"
            className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 id="activity-title" className="text-base font-bold text-foreground">
                Activity
              </h2>
              <span className="text-xs text-muted-foreground">Audit Log</span>
            </div>

            {activityEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                No activity recorded yet.
              </p>
            ) : (
              <div className="relative pl-5 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                {activityEvents.map((item) => (
                  <div key={item.id} data-testid="activity-item" className="relative text-xs space-y-1">
                    <span className="absolute -left-5 top-1 w-3 h-3 rounded-full border-2 border-background bg-primary" />
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">{item.title}</p>
                      {item.badge && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-muted text-muted-foreground">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {item.detail && <p className="text-muted-foreground">{item.detail}</p>}
                    {item.actor && (
                      <p className="text-muted-foreground font-medium">By: {item.actor}</p>
                    )}
                    {item.comment && (
                      <blockquote className="italic border-l border-primary/40 pl-2 text-muted-foreground">
                        &ldquo;{item.comment}&rdquo;
                      </blockquote>
                    )}
                    <span className="text-[11px] text-muted-foreground/70 block">
                      {formatDisplayDate(item.at)} {formatDisplayTime(item.at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 5. COLLAPSIBLE TRACKING PLACEHOLDER (Spec 4 S6, Spec 15.7) */}
      {/* ============================================================ */}
      <section
        id="tracking-stepper"
        data-testid="tracking-stepper"
        aria-labelledby="tracking-title"
        className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4"
      >
        <button
          type="button"
          onClick={() => setIsTrackingExpanded(!isTrackingExpanded)}
          className="w-full flex items-center justify-between text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg py-1 min-h-[44px]"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Lifecycle Tracking
            </span>
            <h2 id="tracking-title" className="text-lg font-bold text-foreground font-display">
              Request Delivery Pipeline
            </h2>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
              isTrackingExpanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isTrackingExpanded && (
          <div className="space-y-3 pt-2">
            <div className="rounded-xl border border-primary/30 bg-primary/[0.03] p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center">
                  1
                </span>
                <span className="text-sm font-semibold text-foreground">Approved</span>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {isLive ? 'Live' : 'Active'}
              </span>
            </div>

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
        )}
      </section>

      {/* WITHDRAW CONFIRMATION DIALOG */}
      <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw request</DialogTitle>
            <DialogDescription>
              Are you sure you want to withdraw this request? The approval instance will be stopped immediately and reserved budget will be released.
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
