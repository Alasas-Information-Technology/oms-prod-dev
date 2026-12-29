'use client';

import { personDisplayName } from '@/lib/request-flow/approval-steps';
import { ScoringWeights } from './ScoringWeights';
import { ProfileChanges } from './ProfilePreset';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  History,
  AlertTriangle,
  FileText,
  AlertCircle,
  DollarSign,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Amount } from '@/components/oms/budget/Amount';
import { EssentialsStrip } from '@/components/oms/requests/ui/EssentialsStrip';
import { FlexisAdviceSection } from './FlexisAdviceSection';
import { FlagBadge } from '@/components/oms/requests/ui/FlagBadge';
import { useAuth } from '@/context/AuthContext';
import { DecisionPanel } from '@/components/approval/DecisionPanel';
import { RequestVendorNames } from './RequestVendors';
import { NextActionButton } from '@/components/approval/NextActionButton';
import type { NextActionDto } from '@/lib/approval/types';
import { ApprovalPanel } from '@/components/approval/ApprovalPanel';
import type { RequisitionSummaryResponseDto } from '@/lib/requisition/requests-api';
import type { RequestSourcingLine } from '@/lib/request-flow/vendors';
import { RequestSourcing } from './RequestSourcing';

import { useCatalog } from '@/lib/request-flow/use-catalog';
import { STEP_CAPTIONS } from '@/lib/request-flow/approval-steps';
import { getRequestPage, getSubjectApproval, openRevision, withdrawRequest } from '@/lib/request-flow/api';
import type {
  RequestPage,
  SubjectApprovalInstance,
  ApprovalRouteStep,
  SavedBudgetLineDetail,
} from '@/lib/request-flow/types';
import Loader from '../ui/loader';

interface RequestDetailPageProps {
  id: string;
  initialPage?: RequestPage | null;
  requestedLineId?: string | null;
  verifiedLineLabel?: string;
  nextAction?: NextActionDto | null;
  onRefresh?: () => void;
  canReviewCvs?: boolean;
  sourcingLines?: RequestSourcingLine[];
}

function approvalLineId(page: RequestPage, requestedLineId?: string | null, verifiedLineLabel?: string) {
  if (!requestedLineId || page.lineId === requestedLineId) return page.lineId;
  return verifiedLineLabel || page.lines?.some(line => line.lineId === requestedLineId) ? requestedLineId : undefined;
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

const stepNames: Record<string, string> = {
  SECTION_HEAD: 'Section Head',
  DEPARTMENT_HEAD: 'Department Head',
  HR: 'HR',
  FINANCE: 'Finance',
};

const eventLabels: Record<string, string> = {
  SUBMITTED: 'Request submitted',
  RESUBMITTED: 'Request resubmitted',
  TASK_APPROVED: 'Approval recorded',
  TASK_REJECTED: 'Reviewer declined',
  SENT_BACK: 'Request sent back',
  TASK_SENT_BACK: 'Request sent back',
  WITHDRAWN: 'Request withdrawn',
  CANCELLED: 'Request cancelled',
  EXPIRED: 'Request expired',
  APPROVED: 'Request approved',
  INSTANCE_APPROVED: 'Request approved',
  COMPLETED: 'Approval completed',
  REASSIGNED: 'Reviewer reassigned',
  TASK_REASSIGNED: 'Reviewer reassigned',
  ESCALATED: 'Review escalated',
};

function RequestSections({ sections }: { sections: { id: string; label: string }[] }) {
  const targets = sections.map(section => section.id).join(',');
  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (targets.split(',').includes(target)) document.getElementById(target)?.scrollIntoView();
  }, [targets]);
  return <nav aria-label="Request sections" className="flex flex-wrap gap-4">
        {sections.map(section => <a key={section.id} href={`#${section.id}`}
          className="hidden min-h-11 items-center font-medium underline underline-offset-4 sm:inline-flex">{section.label}</a>)}
        <select aria-label="Request section" defaultValue="" className="min-h-11 w-full rounded-md border bg-card px-3 sm:hidden"
          onChange={event => { window.location.hash = event.target.value; }}>
          <option disabled value="">Jump to section</option>
          {sections.map(section => <option key={section.id} value={section.id}>{section.label}</option>)}
        </select>
      </nav>;
}

export function RequestDetailPage({ id, initialPage, requestedLineId, verifiedLineLabel, nextAction, onRefresh, canReviewCvs, sourcingLines = [] }: RequestDetailPageProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { routes, loading: catalogLoading } = useCatalog();

  const [page, setPage] = useState<RequestPage | null>(initialPage ?? null);
  const [summary, setSummary] = useState<RequisitionSummaryResponseDto | null>(null);
  const [subjectApproval, setSubjectApproval] = useState<SubjectApprovalInstance | null>(null);
  const [approvalRead, setApprovalRead] = useState<'loading' | 'ready' | 'error'>(
    initialPage && approvalLineId(initialPage, requestedLineId, verifiedLineLabel) ? 'loading' : 'ready',
  );
  const [isLoading, setIsLoading] = useState<boolean>(!initialPage);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Withdraw dialog state
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Editing / revision loading state
  const [isOpeningRevision, setIsOpeningRevision] = useState(false);

  const withdrawInputId = useId();
  const approvalProgressId = useId();
  const recentActivityId = useId();

  const loadVersion = useRef(0);

  // Load request page and approval instance
  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      const version = ++loadVersion.current;
      try {
        // Earlier requisitions share this endpoint and return the list summary.
        const pageData = await getRequestPage(id) as RequestPage | RequisitionSummaryResponseDto;
        if (version !== loadVersion.current || signal?.aborted) return;
        setLoadError(null);
        if ('requestNo' in pageData) {
          setSummary(pageData);
          return;
        }
        // Drafts open in the wizard
        if (pageData.status === 'DRAFT') {
          router.replace(`/app/requests/${id}/edit`);
          return;
        }
        setPage(pageData);

        const lineId = approvalLineId(pageData, requestedLineId, verifiedLineLabel);
        setSubjectApproval(null);
        if (lineId) {
          setApprovalRead('loading');
          try {
            const approval = await getSubjectApproval(lineId);
            if (version === loadVersion.current && !signal?.aborted) {
              setSubjectApproval(approval);
              setApprovalRead('ready');
            }
          } catch {
            if (version === loadVersion.current && !signal?.aborted) {
              setSubjectApproval(null);
              setApprovalRead('error');
            }
          }
        } else {
          setApprovalRead('ready');
        }
      } catch (err) {
        if (version === loadVersion.current && !signal?.aborted)
          setLoadError(err instanceof Error ? err.message : 'Failed to load request');
      } finally {
        if (version === loadVersion.current && !signal?.aborted) setIsLoading(false);
      }
    },
    [id, requestedLineId, router, verifiedLineLabel],
  );

  useEffect(() => {
    const controller = new AbortController();
    // Start the read after mount, including after Strict Mode's setup/cleanup cycle.
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) return loadData(controller.signal);
    });
    return () => controller.abort();
  }, [loadData]);

  const refresh = () => {
    onRefresh?.();
    setIsLoading(true);
    void loadData();
  };

  const activeApprovalLineId = page && approvalLineId(page, requestedLineId, verifiedLineLabel);
  // Polling every 10s while document is visible, stops when terminal state reached
  useEffect(() => {
    const lineId = activeApprovalLineId;
    if (!lineId) return;

    const terminalStatuses = ['APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED', 'CANCELLED', 'SENT_BACK'];
    if (subjectApproval && terminalStatuses.includes(subjectApproval.status)) {
      return;
    }
    if (page?.status && ['COMPLETED', 'DECLINED', 'WITHDRAWN', 'AUTO_CLOSED'].includes(page.status)) {
      return;
    }

    let cancelled = false;
    const interval = setInterval(async () => {
      if (document.hidden) return;
      try {
        const updatedApproval = await getSubjectApproval(lineId);
        if (cancelled) return;
        if (terminalStatuses.includes(updatedApproval.status)) {
          const updatedPage = await getRequestPage(id);
          if (!cancelled) setPage(updatedPage);
          clearInterval(interval);
        }
        if (!cancelled) setSubjectApproval(updatedApproval);
      } catch {
        // Silently ignore background polling transient errors
      }
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [id, activeApprovalLineId, page?.status, subjectApproval]);

  // Derive route display names
  const chosenRouteInfo = useMemo(() => {
    const code = page?.chosenRoute || page?.preferredRouteCode;
    return routes.find((r) => r.routeCode === code) || null;
  }, [page?.chosenRoute, page?.preferredRouteCode, routes]);

  const handleEditRequest = async () => {
    setIsOpeningRevision(true);
    const toastId = toast.loading('Opening revision…');
    try {
      await openRevision(id);
      toast.success('Revision ready to edit', { id: toastId });
      router.push(`/app/requests/${id}/edit`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not open the revision', { id: toastId });
    } finally {
      setIsOpeningRevision(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    const reason = withdrawReason.trim();
    if (reason.length < 3 || reason.length > 500) {
      setWithdrawError('Reason must be between 3 and 500 characters.');
      return;
    }
    setIsWithdrawing(true);
    setWithdrawError(null);
    const toastId = toast.loading('Withdrawing request…');
    try {
      await withdrawRequest(id, reason, crypto.randomUUID());
      toast.success('Request withdrawn', { id: toastId });
      setIsWithdrawOpen(false);
      setWithdrawReason('');
      onRefresh?.();
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not withdraw the request', { id: toastId });
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (isLoading) {
    return (
      <div
        className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-4"
        role="status"
      >
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin motion-reduce:animate-none" />
        <p className="text-muted-foreground font-medium text-base">Loading request details…</p>
      </div>
    );
  }

  if (summary && !loadError) {
    const line = requestedLineId
      ? summary.lines.find(item => item.id === requestedLineId)
      : summary.lines.find(item => item.id === summary.routeLineId) ?? summary.lines[0];
    const showRoute = Boolean(line && summary.route.length);
    const decisions = summary.route.filter(step => step.decidedAt);
    const sections = [
      { id: 'overview', label: 'Overview' },
      ...(showRoute ? [{ id: 'approvals', label: 'Approvals' }] : []),
      ...(sourcingLines.length ? [{ id: 'vendors', label: 'Vendors and CVs' }] : []),
      ...(decisions.length ? [{ id: 'activity', label: 'Activity' }] : []),
    ];
    return <div className="min-w-0 space-y-4 p-4 [overflow-wrap:anywhere] [&_section]:scroll-mt-24">
      <header className="flex flex-wrap items-center gap-3">
        <bdi dir="ltr">{summary.requestNo}</bdi>
        <h1 className="text-2xl font-bold">{summary.title}</h1>
        <FlagBadge text={summary.status.label} variant="info" />
        <div data-testid="request-next-action">
          {canReviewCvs && summary.status.tab === 'APPROVED'
            ? <Button asChild className="min-h-11"><a href="#vendors">Review CVs</a></Button>
            : <NextActionButton action={summary.nextAction} onClick={showRoute && summary.nextAction?.code !== 'REVISE_AND_RESUBMIT'
              ? () => { window.location.hash = 'approvals'; } : undefined} />}
        </div>
      </header>
      <RequestSections sections={sections} />
      <section id="overview" className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Overview</h2>
        {summary.justification && <p>{summary.justification}</p>}
        {summary.lines.map(item => <p key={item.id}>{item.designation?.name} · {item.status.label}</p>)}
        <p>Requested budget <Amount value={summary.budget.requested} /></p>
        <RequestVendorNames vendors={summary.vendors} />
      </section>
      {requestedLineId && !line && <p role="alert">This approval line is unavailable.</p>}
      {line && showRoute && <section id="approvals">
        <h2 className="font-semibold">Approvals</h2>
        <ApprovalPanel key={line.id} subjectType="REQUISITION_LINE" subjectId={line.id}
          requisitionId={requestedLineId ? undefined : id} onDecisionComplete={refresh} />
      </section>}
      {sourcingLines.length > 0 && <RequestSourcing id={id} lines={sourcingLines} />}
      {decisions.length > 0 && <section id="activity" className="space-y-2 rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Activity</h2>
        {decisions.map(step => <p key={step.step}>{step.type} · {step.state} · {step.decidedAt}</p>)}
      </section>}
    </div>;
  }

  if (loadError || !page) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="border border-destructive/20 bg-destructive/5 rounded-xl p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
          <h2 className="text-lg font-semibold text-foreground">Could not load request</h2>
          <p className="text-sm text-muted-foreground">
            {loadError || 'The requested requisition could not be found.'}
          </p>
          <Button variant="outline" onClick={refresh} className="min-h-[44px]">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const approvalStatus = subjectApproval?.status ?? page.approvalSummary?.status;
  const isLive = page.status === 'COMPLETED' || approvalStatus === 'APPROVED';
  const isSentBack = page.status === 'SENT_BACK' || approvalStatus === 'SENT_BACK';
  const isRejected = page.status === 'DECLINED' || approvalStatus === 'REJECTED';
  const isWithdrawn = page.status === 'WITHDRAWN' || approvalStatus === 'WITHDRAWN';
  const isAutoClosed =
    page.status === 'AUTO_CLOSED' || approvalStatus === 'EXPIRED' || approvalStatus === 'CANCELLED';
  const hasOutcome = isLive || isSentBack || isRejected || isWithdrawn || isAutoClosed;
  const statusLabel = isLive
    ? 'Approved'
    : isSentBack
      ? 'Sent back'
      : isRejected
        ? 'Declined'
        : isWithdrawn
          ? 'Withdrawn'
          : isAutoClosed
            ? 'Closed'
            : page.status === 'SUBMITTED'
              ? 'In approval'
              : page.statusLabel;
  const requestedAmountMinor =
    page.budget?.cost?.requestedAmountMinor ?? subjectApproval?.summary?.amountMinor;
  const routeName =
    chosenRouteInfo?.routeName ||
    subjectApproval?.summary?.attributes?.route?.name ||
    page.chosenRoute ||
    page.preferredRouteCode ||
    'Unavailable';
  const fundingTypeLabel = page.budget?.fundingType
    ? { BUDGETED: 'Budgeted', UNBUDGETED: 'Unbudgeted', UNALLOCATED: 'Unallocated' }[page.budget.fundingType]
    : 'Unavailable';
  const lines = page.budget?.lines ?? [];
  const requesterLines = lines.filter((line) => line.allocationSource !== 'FINANCE');
  const financeLines = lines.filter((line) => line.allocationSource === 'FINANCE');
  const shortfallMinor =
    page.budget?.shortfallMinor ??
    Math.max(0, (requestedAmountMinor ?? 0) - lines.reduce((sum, line) => sum + line.allocatedMinor, 0));
  const approvalLoading = approvalRead === 'loading';
  const route = subjectApproval?.route ?? [];
  const stages = [...new Set(route.map((step) => step.stage))].sort((a, b) => a - b);
  const pendingSteps = route.filter((step) => step.state === 'PENDING' || step.state === 'CURRENT');
  const taskStepKey = subjectApproval?.myTask?.stepKey;
  const myStep =
    pendingSteps.find((step) => step.stepKey === taskStepKey) ??
    pendingSteps.find((step) =>
      step.tasks.some(
        (task) =>
          task.status === 'PENDING' && task.assignee?.id?.toLowerCase() === user?.userId?.toLowerCase(),
      ),
    ) ??
    (pendingSteps.length === 1 ? pendingSteps[0] : undefined);
  const isBudgetOwner = myStep?.stepKey === 'BUDGET_OWNER';
  const isFinancePending =
    !hasOutcome &&
    (route.some(
      (step) => step.stepKey === 'FINANCE' && !['DONE', 'SKIPPED', 'NOT_REQUIRED'].includes(step.state),
    ) ||
      (shortfallMinor > 0 && financeLines.length === 0));
  const myTask =
    activeApprovalLineId && !hasOutcome && subjectApproval?.myTask?.allowedActions.length ? subjectApproval.myTask : null;
  const reviewedLineIndex = page.lines?.findIndex(line => line.lineId === requestedLineId) ?? -1;
  const reviewedLine = page.lines?.[reviewedLineIndex];
  const isSiblingReview = Boolean(requestedLineId && requestedLineId !== page.lineId);
  const reviewSubject = requestedLineId && activeApprovalLineId
    ? verifiedLineLabel ?? [
        reviewedLineIndex >= 0 ? `Line ${reviewedLineIndex + 1}` : "Requisition line",
        reviewedLine?.roleName || subjectApproval?.summary?.title || (!isSiblingReview ? page.roleName : null),
      ].filter(Boolean).join(" · ")
    : undefined;
  const getLineReservationStatus = (line: SavedBudgetLineDetail) => {
    if (line.releasedMinor && !line.reservedMinor) return 'Released';
    if (isLive && line.allocatedMinor) return 'Locked after approval';
    if ((isRejected || isWithdrawn || isAutoClosed) && line.allocatedMinor) return 'Released';
    return line.reservedMinor ? 'Reserved' : 'Not reserved';
  };
  const getLineDecisionLabel = (decision?: string | null) =>
    decision === 'APPROVED' ? 'Approved' : decision === 'REJECTED' ? 'Rejected' : 'Pending';
  const stepStatus = (step: ApprovalRouteStep) => {
    if (step.outcome === 'REJECTED') return 'Declined';
    if (step.outcome === 'APPROVED') return step.kind === 'INFORM' ? 'Completed' : 'Approved';
    if (step.tasks.some((task) => task.status === 'SENT_BACK')) return 'Sent back';
    if (step.state === 'DONE') {
      // Older reads collapsed a rejected step to DONE. Mixed votes do not identify its outcome.
      if (isRejected && step.tasks.some((task) => task.status === 'REJECTED'))
        return step.tasks.some((task) => task.status === 'APPROVED') ? 'Completed' : 'Declined';
      return step.kind === 'INFORM' ? 'Completed' : 'Approved';
    }
    if (step.state === 'SKIPPED' || step.state === 'NOT_REQUIRED') return 'Not needed';
    if (hasOutcome) return 'Stopped';
    return pendingSteps.includes(step) ? 'Reviewing' : 'Waiting';
  };
  const completedStages = stages.filter((stage) =>
    route.filter((step) => step.stage === stage)
      .every((step) => ['Approved', 'Completed', 'Not needed'].includes(stepStatus(step))),
  );
  const ownerName = personDisplayName(page.ownerName);
  const activity = [
    ...(page.activity ?? []).map((item) => ({
      at: item.date,
      title: item.description,
      actor: '',
      comment: '',
    })),
    ...(subjectApproval?.timeline ?? [])
      .filter((event) => eventLabels[event.type])
      .map((event) => ({
        at: event.at,
        title: eventLabels[event.type],
        actor: personDisplayName(event.actor?.name) ?? '',
        comment: event.comment ?? '',
      })),
  ]
    .filter((item) => Number.isFinite(Date.parse(item.at)))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const recent = [...new Map(activity.map((item) => [JSON.stringify(item), item])).values()].slice(0, 5);
  const outcomeEvent = activity.find(
    (item) => item.title === (isSentBack ? 'Request sent back' : 'Reviewer declined'),
  );
  const answers = page.answers;
  const recommendation =
    routes.find((route) => route.routeCode === page.recommendedRoute)?.routeName || page.recommendedRoute;
  const selectedScore = page.adviceSummary?.scores.find(
    (score) => score.routeCode === (page.chosenRoute || page.preferredRouteCode),
  );
  const attrs = subjectApproval?.summary?.attributes;
  const routeSnapshot = attrs?.route;
  const facts = [
    ['Work type', answers.workType?.name],
    ['Level', answers.level?.name],
    ['Business area', answers.area?.name],
    ['Location', answers.location?.name],
    ['Requested start', answers.speed?.name],
    ['Working hours', answers.hours?.name],
    ['Situation', answers.situation?.name],
    ['Engagement period', answers.duration?.name],
    ['Cost basis', answers.costBasis?.name],
    ['Route lead time', chosenRouteInfo?.startText ?? routeSnapshot?.startsIn],
    ['Route commitment', chosenRouteInfo?.commitmentText ?? routeSnapshot?.commitment],
    ['Cost model', chosenRouteInfo?.costModel ?? routeSnapshot?.costModel],
    ['Funding class', chosenRouteInfo?.fundingClass ?? routeSnapshot?.fundingClass],
    ...(recommendation ? [['Recommended route', recommendation]] : []),
    ...(selectedScore?.fitPct != null ? [['Selected route fit', `${selectedScore.fitPct}%`]] : []),
    ...(page.choice?.reason ? [['Reason for route choice', page.choice.reason]] : []),
  ];
  const financeDecision = myStep?.stepKey === 'FINANCE' || Boolean(myStep?.name.toLowerCase().includes('finance'));
  const decisionPanel = myTask && subjectApproval ? (
    <div data-testid="approver-decision-panel" className={financeDecision ? 'order-3 min-w-0' : 'order-5 min-w-0 supports-[reading-flow:flex-visual]:order-2'}>
      <DecisionPanel
        compact
        financeWorkspace={financeDecision}
        requisitionId={id}
        instanceId={subjectApproval.instanceId}
        myTask={myTask}
        decisionSubject={reviewSubject}
        attributes={{
          requisitionId: id,
          budgetLines: lines,
          requesterLines,
          scoring: reviewedLine?.scoring ?? (isSiblingReview ? null : page.scoring),
          jobProfile: reviewedLine?.jobProfile ?? (isSiblingReview ? null : page.jobProfile),
          roleText: reviewedLine?.roleName ?? (isSiblingReview ? undefined : page.roleText ?? page.roleName),
          adviceMix: isSiblingReview ? null : page.adviceMix,
          jdAdditionalText: isSiblingReview ? null : page.jdAdditionalText ?? page.jd?.additionalText ?? page.needText,
          jdAdditionalTextLabel: page.jdAdditionalTextLabel ?? page.jd?.additionalTextLabel,
          ...subjectApproval.summary?.attributes,
          budgetShortfallMinor:
            page.budget?.shortfallMinor ?? subjectApproval.summary?.attributes?.budgetShortfallMinor,
          additionalBudgetReason:
            page.budget?.additionalBudgetReason ??
            subjectApproval.summary?.attributes?.additionalBudgetReason,
        }}
        currentUserId={user?.userId}
        currentStepKey={myStep?.stepKey}
        stepName={myStep?.name}
        onDecisionComplete={refresh}
        onConflictReload={refresh}
      />
    </div>
  ) : null;
  const approvals = Boolean(approvalRead !== 'ready' || route.length || myTask || page.approvalSummary || subjectApproval);
  const sections = [
    { id: 'overview', label: 'Overview' },
    ...(approvals ? [{ id: 'approvals', label: 'Approvals' }] : []),
    ...(sourcingLines.length ? [{ id: 'vendors', label: 'Vendors and CVs' }] : []),
    ...(recent.length ? [{ id: 'activity', label: 'Activity' }] : []),
  ];
  const actionTarget = approvals ? '#approvals' : recent.length ? '#activity' : '#overview';
  return (
    <div
      className="@container mx-auto w-full min-w-0 space-y-4 px-2 py-4 text-foreground [overflow-wrap:anywhere] sm:px-5 sm:py-6"
      data-testid="request-detail-container"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <bdi dir="ltr" className="font-medium">{page.requisitionNo}</bdi>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {page.roleName || page.role?.name || 'Requisition request'}
          </h1>
          <span data-testid="chip-status">
            <FlagBadge
              className="text-foreground"
              text={statusLabel || 'Status unavailable'}
              variant={isLive ? 'success' : isRejected ? 'danger' : isSentBack ? 'warning' : 'info'}
            />
          </span>
        </div>
        {!page.lines?.length && page.jobProfile?.changed?.length ? (
          <div className="basis-full"><ProfileChanges profile={page.jobProfile} /></div>
        ) : null}
        <div data-testid="request-next-action">
          {isSentBack && page.canEdit ? (
            <Button className="min-h-11" data-testid="edit-request-button" disabled={isOpeningRevision} onClick={handleEditRequest}>
              {isOpeningRevision ? 'Opening…' : 'Edit request'}
            </Button>
          ) : canReviewCvs && !myTask && isLive ? (
            <Button asChild className="min-h-11"><a href="#vendors">Review CVs</a></Button>
          ) : nextAction ? (
            <NextActionButton action={nextAction} onClick={['REVISE_AND_RESUBMIT', 'CONTINUE_DRAFT'].includes(nextAction.code) || (nextAction.code === 'REVIEW_AND_APPROVE' && !myTask)
              ? undefined : () => { window.location.hash = actionTarget; }} />
          ) : myTask ? <Button asChild className="min-h-11"><a href="#approvals">Review and approve</a></Button> : null}
        </div>
      </header>
      {requestedLineId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm">
          {reviewSubject ? (
            <p className="font-medium">Reviewing {reviewSubject}</p>
          ) : (
            <p role="alert">This approval line is unavailable on {page.requisitionNo}. Check its latest status in the queue.</p>
          )}
          <Button variant="outline" size="sm" onClick={() => router.push("/app/approvals")}>Back to approvals</Button>
        </div>
      )}
      <RequestSections sections={sections} />
      <div className="space-y-4 [&_section]:scroll-mt-24">
        <div id="overview" className="min-w-0 scroll-mt-24 space-y-4">
          <section className="order-1 min-w-0 rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
            <h2 className="font-semibold">Overview</h2>
            <EssentialsStrip
              className="mt-3 grid-cols-2 rounded-lg border border-border bg-muted/40 p-3 sm:p-4 md:grid-cols-2 @min-[62rem]:grid-cols-4 [&>div]:min-w-0"
              items={[
                { label: 'Positions', value: page.resources },
                {
                  label: 'Selected route',
                  value: (
                    <span className="rounded bg-primary/10 px-2 py-0.5" data-testid="chip-route">
                      {catalogLoading && !subjectApproval?.summary?.attributes?.route?.name && !chosenRouteInfo
                        ? <span role="status">Loading route…</span>
                        : routeName}
                    </span>
                  ),
                },
                {
                  label: 'Funding',
                  value: (
                    <div data-testid="chip-funding-type">
                      <FlagBadge
                        text={fundingTypeLabel}
                        variant={fundingTypeLabel === 'Budgeted' ? 'info' : 'warning'}
                        className="text-foreground"
                        icon={<DollarSign className="size-3 shrink-0" aria-hidden="true" />}
                      />
                    </div>
                  ),
                },
                {
                  label: 'Requested amount',
                  value:
                    requestedAmountMinor == null ? (
                      'Unavailable'
                    ) : (
                      <Amount value={requestedAmountMinor} useCode />
                    ),
                },
              ]}
            />
          </section>
          {page.adviceMix && (
            <FlexisAdviceSection mix={page.adviceMix} defaultOpen={page.status !== 'DRAFT'} />
          )}
          {page.vendors && (page.vendors.names.length > 0 || page.vendors.ignoredText) && (
            <div className="order-3 rounded-xl border bg-card p-4">
              <RequestVendorNames vendors={page.vendors} />
            </div>
          )}
          <section
            data-testid="request-brief-card"
            className="order-3 min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5"
          >
            <h2 className="mb-3 flex items-center gap-2 border-b border-border pb-3 font-semibold">
              <FileText className="size-4 text-primary" />
              Request brief
            </h2>
            {page.jd?.standardText && (
              <div className="space-y-1 text-sm" data-testid="request-detail-jd">
                <h3 className="font-medium">Standard job description</h3>
                <p className="max-w-[75ch] whitespace-pre-line">{page.jd.standardText}</p>
              </div>
            )}
            <div className="mt-3 space-y-1 text-sm">
              <h3 className="font-medium">{page.jdAdditionalTextLabel ?? page.jd?.additionalTextLabel ?? 'The need and additions to the job description'}</h3>
              <p className="max-w-[75ch] whitespace-pre-wrap">{page.jdAdditionalText || page.jd?.additionalText || page.needText || 'No additions provided.'}</p>
            </div>
            <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t border-border pt-3">
              <div>
                <dt className="text-muted-foreground">Job family</dt>
                <dd className="font-semibold text-foreground">
                  {page.answers?.area?.name ?? 'Not specified'}
                </dd>
              </div>
              {page.role?.name && (
                <div>
                  <dt className="text-muted-foreground">Job level</dt>
                  <dd className="font-semibold text-foreground">{page.role.name}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground">Engagement period</dt>
                <dd className="font-semibold text-foreground">
                  {page.durationValue && page.durationUnit
                    ? `${page.durationValue} ${page.durationUnit === 'WEEK' ? (page.durationValue === 1 ? 'week' : 'weeks') : (page.durationValue === 1 ? 'month' : 'months')}`
                    : page.answers?.duration?.name ?? 'Not specified'}
                </dd>
              </div>
            </dl>
            {page.scoringReadiness && !page.scoringReadiness.ready && page.scoringReadiness.message && (
              <p role="status" data-testid="scoring-readiness-note" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                {page.scoringReadiness.message}
              </p>
            )}
            <details data-testid="request-other-answers" className="mt-3 border-t border-border pt-2">
              <summary className="cursor-pointer py-2 text-sm font-medium">Work and route details</summary>
              <dl className="mt-2 grid grid-cols-2 gap-4 text-sm">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd>{value || 'Unavailable'}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </section>
          <div className="order-4 min-w-0 space-y-3 empty:hidden">
            {page.lines?.length ? page.lines.map((line) => line.scoring ? (
              <div key={line.lineId} className="space-y-2">
                {line.roleName && <p className="text-sm font-medium">{line.roleName}</p>}
                <ProfileChanges profile={line.jobProfile} />
                <ScoringWeights scoring={line.scoring} />
              </div>
            ) : null) : page.scoring ? <ScoringWeights scoring={page.scoring} /> : null}
          </div>
          {/* B. BUDGET CARD (Spec 15.7: Lines with owner, requested amount, reserved/released, decision, grades table) */}
          <section
            data-testid="request-budget-card"
            aria-labelledby="budget-card-title"
            className="order-4 min-w-0 space-y-6 rounded-xl border border-border bg-card p-4 sm:p-5"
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
                {requestedAmountMinor == null ? (
                  <span>Unavailable</span>
                ) : (
                  <Amount
                    data-testid="request-budget-amount"
                    value={requestedAmountMinor}
                    useCode
                    className="text-lg font-semibold tabular-nums text-foreground"
                  />
                )}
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
                  This request routes directly to Finance for budget allocation approval rather than standard
                  cost-center owners.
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
                    className="w-full min-w-max text-left text-xs text-foreground"
                  >
                    <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="p-3">
                          Grade
                        </th>
                        <th scope="col" className="p-3">
                          Positions
                        </th>
                        <th scope="col" className="p-3">
                          Salary Range (Monthly)
                        </th>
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
                            <Amount value={grade.salaryMinMinor} useCode /> –{' '}
                            <Amount value={grade.salaryMaxMinor} useCode />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Shortfall line while Finance is pending (Spec 16.4) */}
            {isFinancePending && shortfallMinor > 0 && (
              <div
                data-testid="request-budget-shortfall-line"
                className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 text-xs"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-amber-900 dark:text-amber-200">
                    Shortfall:{' '}
                    <Amount value={shortfallMinor} useCode className="font-bold" />{' '}
                    (Pending Finance allocation)
                  </span>
                </div>
                <FlagBadge
                  text="Finance review pending"
                  variant="warning"
                  className="text-foreground"
                  icon={<Clock className="size-3.5 shrink-0" aria-hidden="true" />}
                />
              </div>
            )}

            {/* Budget Lines: Two Distinct Groups (Spec 16.4) */}
            {/* Group 1: Requester Allocations */}
            <div className="space-y-3" data-testid="requester-allocations-group">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                Requester Allocations
              </span>

              {requesterLines.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  {page.budget?.fundingType === 'UNBUDGETED'
                    ? 'No budget lines allocated (Unbudgeted request).'
                    : 'No requester budget lines attached.'}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table
                    data-testid="request-budget-lines-table"
                    className="w-full min-w-max text-left text-xs text-foreground"
                  >
                    <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="p-3">
                          Budget Line
                        </th>
                        <th scope="col" className="p-3">
                          Cost Center Owner
                        </th>
                        {isBudgetOwner && (
                          <th scope="col" className="p-3">
                            Available budget
                          </th>
                        )}
                        <th scope="col" className="p-3">
                          Amount
                        </th>
                        <th scope="col" className="p-3">
                          Reservation State
                        </th>
                        <th scope="col" className="p-3">
                          Owner Decision
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {requesterLines.map((line) => {
                        const reservationState = getLineReservationStatus(line);
                        const decisionLabel = getLineDecisionLabel(line.decision);

                        return (
                          <tr
                            key={line.budgetLineId}
                            data-testid={`budget-line-row-${line.code}`}
                            className="hover:bg-muted/20"
                          >
                            <td className="p-3">
                              <span className="font-semibold text-foreground block">{line.code}</span>
                              <span className="text-[11px] text-muted-foreground block">{line.name}</span>
                            </td>
                            <td className="p-3 font-medium text-foreground">
                              {personDisplayName(line.ownerName) ?? 'Unavailable'}
                            </td>
                            {isBudgetOwner && (
                              <td className="p-3">
                                {line.ownerUserId?.toLowerCase() === user?.userId?.toLowerCase() &&
                                  line.availableMinor != null ? (
                                  <Amount
                                    value={line.availableMinor}
                                    useCode
                                    data-testid="budget-owner-available"
                                  />
                                ) : (
                                  '—'
                                )}
                              </td>
                            )}
                            <td
                              className="p-3 font-mono font-semibold text-foreground"
                              data-testid="line-amount"
                            >
                              <Amount value={line.allocatedMinor ?? line.reservedMinor ?? 0} useCode />
                            </td>
                            <td className="p-3" data-testid="line-reservation-status">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${reservationState === 'Locked after approval'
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
                              <FlagBadge
                                text={decisionLabel}
                                variant={decisionLabel === 'Approved' ? 'success' : decisionLabel === 'Rejected' ? 'danger' : 'warning'}
                                className="text-foreground"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Group 2: Allocated by Finance (with who and when) */}
            <div className="space-y-3" data-testid="finance-allocations-group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Allocated by Finance
                </span>
                {financeLines.length > 0 && (
                  <span
                    className="text-[11px] text-muted-foreground font-medium"
                    data-testid="finance-allocation-stamp"
                  >
                    {`By ${personDisplayName(financeLines[0].allocatedByName) ?? 'Finance'}`}
                    {financeLines[0].allocatedAt
                      ? ` · ${formatDisplayDate(financeLines[0].allocatedAt)} ${formatDisplayTime(financeLines[0].allocatedAt)}`
                      : ''}
                  </span>
                )}
              </div>

              {financeLines.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  {isFinancePending
                    ? 'Awaiting Finance allocation approval.'
                    : 'No budget lines allocated by Finance.'}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table
                    data-testid="finance-budget-lines-table"
                    className="w-full min-w-max text-left text-xs text-foreground"
                  >
                    <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                      <tr>
                        <th scope="col" className="p-3">
                          Budget Line
                        </th>
                        <th scope="col" className="p-3">
                          Allocated By
                        </th>
                        <th scope="col" className="p-3">
                          Amount
                        </th>
                        <th scope="col" className="p-3">
                          Reservation State
                        </th>
                        <th scope="col" className="p-3">
                          Decision
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {financeLines.map((line) => {
                        const reservationState = getLineReservationStatus(line);

                        return (
                          <tr
                            key={line.budgetLineId}
                            data-testid={`budget-line-row-${line.code}`}
                            className="hover:bg-muted/20"
                          >
                            <td className="p-3">
                              <span className="font-semibold text-foreground block">{line.code}</span>
                              <span className="text-[11px] text-muted-foreground block">{line.name}</span>
                            </td>
                            <td className="p-3 font-medium text-foreground">
                              {personDisplayName(line.allocatedByName) ?? personDisplayName(line.ownerName) ?? 'Finance'}
                            </td>
                            <td
                              className="p-3 font-mono font-semibold text-foreground"
                              data-testid="line-amount"
                            >
                              <Amount value={line.allocatedMinor ?? line.reservedMinor ?? 0} useCode />
                            </td>
                            <td className="p-3" data-testid="line-reservation-status">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${reservationState === 'Locked after approval'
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
                              <FlagBadge text="Approved" variant="success" className="text-foreground" />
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
        </div>
        {approvals && <div id="approvals" className="scroll-mt-24 space-y-4">
          {decisionPanel}
          <section
            data-testid="approval-stages-row"
            aria-labelledby={approvalProgressId}
            className="order-5 min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5"
          >
            <header className="mb-4 flex items-center gap-2.5">
              <ShieldCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <h2 id={approvalProgressId} className="font-semibold tracking-tight">Approvals</h2>
            </header>
            {!hasOutcome && stages.length > 0 && (
              <div className="mb-5 space-y-2.5 border-b border-border pb-4">
                <p data-testid="stage-item-live" className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                  <strong className="text-lg font-semibold tracking-tight tabular-nums text-foreground">
                    {completedStages.length} of {stages.length}
                  </strong>
                  {' '}approval stages complete
                </p>
                <div className="flex gap-1.5" aria-hidden="true">
                  {stages.map((stage) => (
                    <span key={stage} className={`h-1 flex-1 rounded-full ${completedStages.includes(stage) ? 'bg-primary' : 'bg-border'}`} />
                  ))}
                </div>
              </div>
            )}
            {approvalLoading ? (
              <div role="status">
                <FlagBadge
                  text="Loading approval progress…"
                  variant="info"
                  className="mb-3 text-foreground"
                  icon={<Loader variant='spinner' size={12} aria-hidden="true" />}
                />
              </div>
            ) : !stages.length && (
              <p className="text-sm text-muted-foreground">Approval stages unavailable.</p>
            )}
            <ol className="space-y-1" aria-label="Approval stages">
              {stages.map((stage) => {
                const steps = route.filter((step) => step.stage === stage);
                const active = steps.some((step) => stepStatus(step) === 'Reviewing');
                const complete = completedStages.includes(stage);
                return (
                  <li
                    key={stage}
                    data-testid={`stage-item-${stage}`}
                    className={`grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-2.5 rounded-lg px-2 py-2.5 ${active ? 'bg-primary-tint text-foreground' : ''}`}
                  >
                    <span
                      className={`grid size-6 place-items-center rounded-full border text-[11px] font-semibold tabular-nums ${active ? 'border-primary bg-card text-foreground' : 'border-border text-muted-foreground'}`}
                      aria-hidden="true"
                    >
                      {complete ? <CheckCircle2 className="size-3.5" /> : stage}
                    </span>
                    <div className="min-w-0">
                      {steps.length > 1 && (
                        <p className={`mb-2 text-xs font-semibold ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
                          Parallel reviews
                        </p>
                      )}
                      <ul className="divide-y divide-border" data-testid={steps.length > 1 ? 'stage-parallel-steps' : undefined}>
                        {steps.map((step) => {
                          const status = stepStatus(step);
                          const names = [
                            ...new Set(
                              step.tasks
                                .filter((t) =>
                                  status === 'Reviewing' ? t.status === 'PENDING' : Boolean(t.decidedAt),
                                )
                                .map((t) => personDisplayName(t.decidedBy?.name ?? t.assignee?.name))
                                .filter(Boolean),
                            ),
                          ];
                          return (
                            <li
                              key={step.stepKey}
                              data-testid={`stage-step-${step.stepKey}`}
                              aria-current={status === 'Reviewing' ? 'step' : undefined}
                              className="py-2 text-sm first:pt-0 last:pb-0"
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-semibold">
                                  <span>{stepNames[step.stepKey] ?? step.name}</span>
                                  <span aria-hidden="true">{' · '}</span>
                                  {status === 'Reviewing' || status === 'Declined' ? (
                                    <FlagBadge
                                      text={status}
                                      variant={status === 'Declined' ? 'danger' : 'info'}
                                      className="px-1.5 py-0 text-xs text-foreground"
                                      icon={<></>}
                                    />
                                  ) : (
                                    <span className="text-muted-foreground">{status}</span>
                                  )}
                                </div>
                                <p className={`mt-0.5 text-xs leading-relaxed ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
                                  {[STEP_CAPTIONS[step.stepKey], names.join(', ')].filter(Boolean).join(' · ')}
                                </p>
                                {step.stepKey === 'FINANCE' && shortfallMinor > 0 && (
                                  <p className="mt-1 text-xs font-medium tabular-nums">
                                    Shortfall <Amount value={shortfallMinor} useCode />
                                  </p>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
            {hasOutcome && (
              <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
                <p className="font-semibold">
                  {isLive ? 'Request approved' : isWithdrawn ? 'This request has been withdrawn' : statusLabel}
                  {(isRejected || isSentBack) && outcomeEvent?.actor ? ` by ${outcomeEvent.actor}` : ''}
                </p>
                {(isRejected || isSentBack) && outcomeEvent?.comment && (
                  <blockquote>{outcomeEvent.comment}</blockquote>
                )}
                {isLive && ownerName && (
                  <p>
                    Assigned to {ownerName}
                    {page.ownerTeamName && ` · ${page.ownerTeamName}`}
                  </p>
                )}

              </div>
            )}
          </section>
        </div>}
        {sourcingLines.length > 0 && <RequestSourcing id={id} lines={sourcingLines} />}
        {recent.length > 0 && <section id="activity"
            data-testid="request-activity-list"
            aria-labelledby={recentActivityId}
            className="order-6 min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5"
          >
            <h2 id={recentActivityId} className="flex items-center gap-2 font-semibold">
              <History className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              Activity
            </h2>
            {approvalLoading && (
              <p role="status" className="pt-3 text-sm text-muted-foreground"><Loader variant='spinner' className='mr-2' size={12} /> Loading approval activity…</p>
            )}
            {approvalRead === 'error' && (
              <p className="pt-3 text-sm text-muted-foreground">Approval activity unavailable.</p>
            )}
            {recent.length ? (
              <ol className="mt-4 border-s border-border ms-1 ps-4">
                {recent.map((item) => (
                  <li
                    key={JSON.stringify(item)}
                    data-testid="activity-item"
                    className="relative space-y-1 pb-4 text-sm last:pb-0 before:absolute before:-start-[21px] before:top-1.5 before:size-2 before:rounded-full before:bg-border first:before:bg-primary"
                  >
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {item.actor && `${item.actor} · `}
                      <time dateTime={item.at}>
                        {formatDisplayDate(item.at)}, {formatDisplayTime(item.at)}
                      </time>
                    </p>
                  </li>
                ))}
              </ol>
            ) : approvalRead === 'ready' && (
              <p className="pt-3 text-sm text-muted-foreground">No activity recorded yet.</p>
            )}
          </section>}
        {page.canWithdraw && !isLive && !isRejected && !isWithdrawn && !isAutoClosed && (
          <Button
            variant="outline"
            data-testid="withdraw-request-button"
            onClick={() => setIsWithdrawOpen(true)}
          >
            Withdraw request
          </Button>
        )}
      </div>
      {/* WITHDRAW CONFIRMATION DIALOG */}
      <AlertDialog
        open={isWithdrawOpen}
        onOpenChange={(open) => {
          if (!isWithdrawing) setIsWithdrawOpen(open);
        }}
      >
        <AlertDialogContent className="sm:w-[min(30rem,calc(100vw-1.5rem))] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw request</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to withdraw this request? The approval instance will be stopped
              immediately and reserved budget will be released.
            </AlertDialogDescription>
          </AlertDialogHeader>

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
              <span>Required</span>
              <span>{withdrawReason.trim().length} / 500</span>
            </div>
            {withdrawError && <p className="text-xs font-medium text-destructive">{withdrawError}</p>}
          </div>

          <AlertDialogFooter className="flex gap-2 sm:justify-end">
            <Button data-confirm-cancel=""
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
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
