"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import React, { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ChevronRight, FileText, History, ChevronDown, Info, ExternalLink, ShieldAlert, SearchX } from "lucide-react";
import { EssentialsStrip, EssentialItem } from "@/components/oms/requests/ui/EssentialsStrip";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { ApprovalPanel, NextActionButton } from "@/components/approval";
import { Button } from "@/components/ui/button";
import {
  useRequisitionDetail,
  useResendLine,
  useWithdrawLine,
  useApproverDecision
} from "@/lib/requisition/api";
import { deriveRequestStatus, canViewRequisition } from "@/lib/requisition/mock-service";
import { requestsApi, RequisitionSummaryResponseDto } from "@/lib/requisition/requests-api";
import { useRequisitionDemoStore } from "@/lib/requisition/demo/store";
import { useAuth } from "@/context/AuthContext";
import { getActivePersonaId } from "@/src/lib/demo-data/persona-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { LineCard } from "@/components/oms/requests/ui/LineCard";
import { LineDrawer } from "@/components/oms/requests/ui/LineDrawer";
import { BudgetMeter } from "@/components/oms/requests/ui/BudgetMeter";
import { PositionsTab } from "@/components/oms/requests/ui/PositionsTab";
import { cn } from "@/lib/utils";
import { RequestLine, RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { RequestDetailPage } from "@/components/request-flow/RequestDetailPage";
import { RequestVendorNames } from "@/components/request-flow/RequestVendors";
import { RequestSourcing, useRequestSourcing } from "@/components/request-flow/RequestSourcing";
import { getRequestPage } from "@/lib/request-flow/api";
import type { RequestPage } from "@/lib/request-flow/types";

export default function RequestDetail(props: { params?: Promise<{ id: string }> | { id: string } }) {
  const routeParams = useParams<{ id: string }>();
  const unwrappedParams = props?.params && typeof (props.params as any)?.then === "function"
    ? React.use(props.params as Promise<{ id: string }>)
    : (props?.params as { id: string } | undefined);

  const rawParamId = (routeParams?.id as string) || unwrappedParams?.id;
  const requestIdParam = rawParamId ? decodeURIComponent(rawParamId) : undefined;

  const { data: rawRequest, isLoading: rawIsLoading } = useRequisitionDetail(requestIdParam);
  const { user } = useAuth();
  const [activePersonaId, setActivePersonaId] = useState<string>("usr-omar");
  const [summaryData, setSummaryData] = useState<RequisitionSummaryResponseDto | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState<boolean>(true);

  // Request flow detection (Spec 4 S6)
  const [flowPage, setFlowPage] = useState<RequestPage | null>(null);
  const [isFlowLoading, setIsFlowLoading] = useState<boolean>(true);
  const [isFlowRequest, setIsFlowRequest] = useState<boolean>(false);

  React.useEffect(() => {
    if (!requestIdParam) {
      setIsFlowLoading(false);
      return;
    }
    let cancelled = false;
    setIsFlowLoading(true);
    getRequestPage(requestIdParam)
      .then((data) => {
        if (cancelled) return;
        if (data && data.requisitionNo) {
          setFlowPage(data);
          setIsFlowRequest(true);
        } else {
          setIsFlowRequest(false);
        }
      })
      .catch((err) => {
        console.log('[isFlowRequest failed]:', err?.message, err?.response?.status, err?.response?.data);
        if (cancelled) return;
        setIsFlowRequest(false);
      })
      .finally(() => {
        if (!cancelled) {
          setIsFlowLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requestIdParam]);

  React.useEffect(() => {
    setActivePersonaId(getActivePersonaId());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "oms_demo_persona" && e.newValue) {
        setActivePersonaId(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const searchParams = useSearchParams();
  const isReviewMode = searchParams?.get("review") === "1";
  const requestedLineId = searchParams?.get("lineId") || null;

  React.useEffect(() => {
    if (!requestIdParam) return;
    setIsSummaryLoading(true);
    requestsApi.summary(String(requestIdParam)).then((res) => {
      setSummaryData(res);
      setIsSummaryLoading(false);
    }).catch(() => {
      setIsSummaryLoading(false);
    });
  }, [requestIdParam, activePersonaId]);

  const request = React.useMemo(() => {
    if (rawRequest) return rawRequest;
    if (!summaryData) return null;
    return {
      id: summaryData.id,
      requestId: summaryData.id,
      requestNo: summaryData.requestNo,
      title: summaryData.title,
      department: summaryData.department?.name || "General",
      departmentId: summaryData.department?.id || "dept-1",
      organization: "Dubai Airport Free Zone Authority",
      organizationId: "11111111-DAFA-4111-A111-000000000001",
      requestorId: summaryData.requestor?.id || "usr-1",
      requestorName: summaryData.requestor?.name || "Requester",
      requestorRole: "Requester",
      createdAt: summaryData.dateCreated || new Date().toISOString(),
      updatedAt: summaryData.dateCreated || new Date().toISOString(),
      totalCost: summaryData.estimate || 0,
      status: summaryData.status?.label || "In process",
      route: (summaryData as any).route || [],
      totals: {
        positionsFilled: summaryData.resources?.filled || 0,
        positions: summaryData.resources?.requested || 1,
        estimatedBudget: summaryData.estimate || 0,
        overBudgetLines: 0,
      },
      lines: (summaryData.lines || []).map((l: any, idx: number) => ({
        id: l.id,
        lineId: l.id,
        lineNo: l.lineNo || idx + 1,
        roleText: l.designation?.name,
        title: summaryData.title,
        jobTitle: summaryData.title,
        status: (summaryData.status?.code === "APPROVED" ? "APPROVED" : (summaryData.status?.code === "REJECTED" ? "DECLINED" : "WITH_APPROVER")),
        cost: l.cost,
        resources: l.resources || 1,
        budgetStatus: "UNALLOCATED",
        route: (summaryData as any).route || [],
      })),
      nextAction: summaryData.nextAction,
      secondaryActions: summaryData.secondaryActions,
    } as unknown as RequisitionDetail;
  }, [rawRequest, summaryData]);

  const legacyReviewReady = Boolean(request) && !isFlowLoading && !isFlowRequest;
  // Keep the generic review handoff for older requisitions.
  React.useEffect(() => {
    if (isReviewMode && legacyReviewReady) {
      const timer = setTimeout(() => {
        const panel = document.getElementById("approval-panel");
        if (panel) {
          panel.scrollIntoView({ block: "start" });
        }
        const commentBox = document.getElementById("approval-comment-textarea");
        if (commentBox) {
          (commentBox as HTMLElement).focus();
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [isReviewMode, requestedLineId, legacyReviewReady]);

  type TabKey = "lines" | "approvals" | "budget" | "positions" | "documents" | "history" | "vendors";
  const [chosenTab, setActiveTab] = useState<TabKey>();
  const sourcing = useRequestSourcing(requestIdParam ?? "", !isFlowLoading && !isFlowRequest && Boolean(request));
  const sourcingLines = sourcing.data?.lines ?? [];
  const needsVendors = searchParams?.get("tab") === "vendors" || searchParams?.has("line") || searchParams?.has("sourcingCase");
  const activeTab = chosenTab ?? (sourcingLines.length && needsVendors ? "vendors" : "lines");
  const [selectedLineId, setSelectedLineId] = useState<string>("all");

  const [decisionAnchor, setDecisionAnchor] = useState<HTMLElement>();
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingLine, setEditingLine] = useState<RequestLine | null>(null);

  const resendMutation = useResendLine();
  const withdrawMutation = useWithdrawLine();
  const decisionMutation = useApproverDecision();

  const personaRole = user?.roles?.[0] || "Requestor";
  const isPermitted = request ? (rawRequest ? canViewRequisition(activePersonaId, personaRole, rawRequest) : true) : false;

  const requisitionNo = flowPage?.requisitionNo;
  const flowCrumbs = React.useMemo(
    () => [
      { label: "Requisitions", href: "/app/requests" },
      { label: requisitionNo || "Details" },
    ],
    [requisitionNo],
  );

  if (isFlowLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-6 text-center space-y-4" role="status">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin motion-reduce:animate-none" />
        <p className="text-muted-foreground font-medium text-base">Loading request details…</p>
      </div>
    );
  }

  if (isFlowRequest && flowPage && requestIdParam) {
    const rawLine = rawRequest?.id === flowPage.id ? rawRequest.lines.find(line => line.lineId === requestedLineId) : undefined;
    const summaryLine = summaryData?.id === flowPage.id ? summaryData.lines?.find(line => line.id === requestedLineId) : undefined;
    const siblingNeedsVerification = requestedLineId && requestedLineId !== flowPage.lineId
      && !flowPage.lines?.some(line => line.lineId === requestedLineId);
    const verifiedLineLabel = rawLine
      ? [`Line ${rawLine.lineNo}`, rawLine.roleText || rawLine.designation?.name].filter(Boolean).join(" · ")
      : summaryLine
        ? [`Line ${summaryLine.lineNo}`, summaryLine.designation?.name].filter(Boolean).join(" · ")
        : undefined;
    return (
      <>
        <PageBarBreadcrumbs crumbs={flowCrumbs} />
        {siblingNeedsVerification && !verifiedLineLabel && (rawIsLoading || isSummaryLoading) ? (
          <p role="status" className="p-6 text-muted-foreground">Checking the approval line…</p>
        ) : (
          <RequestDetailPage key={`${requestIdParam}:${requestedLineId ?? ""}`} id={requestIdParam} initialPage={flowPage} requestedLineId={requestedLineId} verifiedLineLabel={verifiedLineLabel} />
        )}
      </>
    );
  }

  const isLoading = (rawIsLoading || isSummaryLoading) || !requestIdParam;

  // State 1: Loading (Skeleton) — Never show not found while loading
  if (isLoading) {
    return (
      <div className="bg-card dark:bg-background min-h-screen flex flex-col" data-testid="detail-loading-skeleton">
        {/* Header Skeleton */}
        <div className="px-6 py-4 bg-card dark:bg-background border-b border-border/50 sticky top-0 z-20">
          <div className="max-w-[1280px] mx-auto animate-pulse">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-24 bg-muted rounded" />
              <div className="h-4 w-4 bg-muted rounded" />
              <div className="h-4 w-32 bg-muted rounded" />
            </div>
            <div className="h-8 w-80 bg-muted rounded mb-3" />
            <div className="h-2 w-48 bg-muted rounded" />
          </div>
        </div>

        {/* Main Content Area Skeleton */}
        <div className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-6 space-y-6 animate-pulse">
          {/* Essentials Strip Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 py-4 border-b border-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-16 bg-muted rounded" />
                <div className="h-5 w-24 bg-muted rounded" />
              </div>
            ))}
          </div>

          {/* Route Card Skeleton */}
          <div className="h-28 bg-surface rounded-lg border border-border p-6" />

          {/* Tabs Skeleton */}
          <div className="flex gap-6 border-b border-border/50 pb-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-5 w-20 bg-muted rounded" />
            ))}
          </div>

          {/* Line Card Skeleton */}
          <div className="h-44 bg-surface rounded-lg border border-border p-6" />
        </div>
      </div>
    );
  }

  // State 2: Not Found — only when ID truly does not exist in dataset
  if (!request) {
    return (
      <div className="bg-card dark:bg-background min-h-screen flex flex-col items-center justify-center p-6 text-center" data-testid="detail-not-found">
        <div className="max-w-md w-full bg-surface border border-border rounded-xl p-8 shadow-xs flex flex-col items-center">
          <div className="size-14 rounded-full bg-muted/60 flex items-center justify-center mb-4 text-muted-foreground">
            <SearchX className="size-7" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Request Not Found</h2>
          <p className="text-sm text-text-secondary mb-6">
            The requisition with identifier <span className="font-semibold text-foreground">"{requestIdParam}"</span> was not found in the system.
          </p>
          <Link href="/app/requests" className="w-full">
            <Button variant="default" className="w-full">
              Back to Requisitions
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // State 3: Not Permitted — when request exists but persona lacks view permissions
  if (!isPermitted) {
    return (
      <div className="bg-card dark:bg-background min-h-screen flex flex-col items-center justify-center p-6 text-center" data-testid="detail-not-permitted">
        <div className="max-w-md w-full bg-surface border border-border rounded-xl p-8 shadow-xs flex flex-col items-center">
          <div className="size-14 rounded-full bg-danger/10 text-danger flex items-center justify-center mb-4">
            <ShieldAlert className="size-7" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Access Restricted</h2>
          <p className="text-sm text-text-secondary mb-6">
            You do not have permission to view requisition <span className="font-semibold text-foreground">{request.requestNo}</span> under your current persona ({personaRole}).
          </p>
          <Link href="/app/requests" className="w-full">
            <Button variant="default" className="w-full">
              Back to My Requests
            </Button>
          </Link>
        </div>
      </div>
    );
  }


  const requestedLine = requestedLineId ? request.lines.find(line => line.lineId === requestedLineId) : undefined;
  if (requestedLineId && !requestedLine) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-6">
        <h1 className="text-xl font-semibold">Approval line unavailable</h1>
        <p className="text-muted-foreground">This line could not be found on {request.requestNo}. Return to the queue to check its latest status.</p>
        <Button asChild variant="outline"><Link href="/app/approvals">Back to approvals</Link></Button>
      </div>
    );
  }

  const currentLine: RequestLine = requestedLine ?? (selectedLineId === "all"
    ? (request.lines[0] || {} as RequestLine)
    : (request.lines.find(l => l.lineId === selectedLineId) || request.lines[0] || {} as RequestLine));

  const hasMultipleLines = request.lines.length > 1;

  // Derive status label for EssentialsStrip
  const formatStatus = (status: string) => {
    switch (status) {
      case "DRAFT": return "Draft";
      case "PENDING_LM": return "With Line Manager";
      case "PENDING_SECTION_HEAD": return "With Section Head";
      case "PENDING_HOD":
      case "PENDING_DEPT_APPROVAL": return "With HOD";
      case "DEPT_APPROVED":
      case "POSITIONS_PENDING": return "Positions Pending";
      case "PENDING_HR":
      case "PENDING_HR_APPROVAL": return "With HR";
      case "PENDING_FINANCE": return "With Finance";
      case "HR_APPROVED": return "Approved";
      case "SENT_BACK":
      case "RETURNED_BY_DEPT":
      case "RETURNED_BY_HR": return "Sent back";
      case "DECLINED":
      case "REJECTED_BY_DEPT":
      case "REJECTED_BY_HR": return "Declined";
      case "WITHDRAWN": return "Withdrawn";
      case "IN_PROGRESS": return "In progress";
      case "COMPLETED": return "Completed";
      default: return status.replace(/_/g, " ");
    }
  };

  // 1. EssentialsStrip (five facts)
  const isOverBudget = Boolean(request.totals?.overBudgetLines || currentLine.budget?.over);
  const essentials: EssentialItem[] = [
    {
      label: "Status",
      value: (
        <span className={cn(
          "px-2 py-0.5 rounded text-xs font-semibold",
          currentLine.status === "SENT_BACK" && "bg-warning/15 text-warning-strong",
          currentLine.status === "HR_APPROVED" && "bg-success/15 text-success",
          currentLine.status === "DECLINED" && "bg-danger/15 text-danger",
          currentLine.status === "WITHDRAWN" && "bg-muted text-text-muted",
          !["SENT_BACK", "HR_APPROVED", "DECLINED", "WITHDRAWN"].includes(currentLine.status) && "bg-primary/10 text-primary"
        )}>
          {formatStatus(currentLine.status || request.status)}
        </span>
      )
    },
    {
      label: "Positions",
      value: `${(request.totals || { positionsFilled: 0, positions: 0 }).positionsFilled} of ${(request.totals || { positionsFilled: 0, positions: 0 }).positions}`
    },
    {
      label: "Budget",
      value: (
        <span className="flex items-center gap-1.5 font-medium">
          AED {((request.totals?.estimatedBudget || currentLine.budget?.estimate || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          {isOverBudget && <FlagBadge />}
        </span>
      )
    },
    {
      label: "Period",
      value: `${(currentLine.engagement || { months: 12 }).months} months`
    },
    {
      label: "Waiting on",
      value: currentLine.waitingOn?.name
        ? `${currentLine.waitingOn.name}${currentLine.waitingOn.role ? ` · ${currentLine.waitingOn.role}` : ''}`
        : "—"
    },
  ];

  // Active route based on line selection or request
  const activeRouteRaw = (selectedLineId === "all" ? request.route : currentLine.route) || request.route || [];

  // ReapprovalRoute: Step 4 shows label (Head of Department), Procurement is greyed, labelled "Next: Procurement", never actionable
  const displayRoute = activeRouteRaw.map((step, idx) => {
    if (step.stage === "HOD" || step.stage === "DEPARTMENT_HEAD" || idx === 3) {
      return {
        ...step,
        label: "Head of Department",
        role: "Head of Department"
      };
    }
    if (step.stage === "PROCUREMENT") {
      return {
        ...step,
        label: "Next: Procurement",
        role: "Next: Procurement",
        informational: true,
        rejectionConsequence: undefined
      };
    }
    return step;
  });

  // 4px progress rail ("Approval · step X of Y")
  const currentStepIdx = displayRoute.findIndex(s => s.state === "CURRENT");
  const currentStepNumber = currentStepIdx >= 0
    ? (currentStepIdx + 1)
    : (displayRoute.every(s => s.state === "DONE") ? displayRoute.length : 4);
  const totalStepsNumber = displayRoute.length > 0 ? displayRoute.length : 6;
  const progressPercentage = Math.min(100, Math.round((currentStepNumber / totalStepsNumber) * 100));

  // Condition for Positions tab (visible once a line is department approved)
  const isDeptApproved = request.lines.some(
    l => l.status === "DEPT_APPROVED" ||
      l.status === "POSITIONS_PENDING" ||
      l.status === "PENDING_HR" ||
      l.status === "HR_APPROVED"
  );

  const isCurrentLineHandedOver = currentLine.status === "HR_APPROVED";

  const tabs: { id: TabKey; label: string }[] = [
    { id: "lines", label: "Lines" },
    { id: "approvals", label: "Approvals" },
    { id: "budget", label: "Budget" },
    ...(sourcingLines.length ? [{ id: "vendors" as const, label: "Vendors and CVs" }] : []),
    ...(isDeptApproved ? [{ id: "positions" as TabKey, label: "Positions" }] : []),
    { id: "documents", label: "Documents" },
    { id: "history", label: "History" },
  ];

  return (
    <div className="bg-card dark:bg-background min-h-screen flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 bg-card dark:bg-background border-b border-border/50 sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm text-text-secondary font-medium">
              <Link href="/app/requests" className="hover:text-foreground">My Requests</Link>
              <ChevronRight className="w-4 h-4" />
              <span className="text-foreground">{request.requestNo}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 mb-2">
            <h1 className="text-2xl font-bold text-foreground">
              {request.title || (request.lines?.length > 0 && (request.lines[0].roleText || request.lines[0].designation?.name) ? ((request.lines[0].roleText || request.lines[0].designation?.name) + (request.lines.length > 1 ? ` +${request.lines.length - 1}` : "")) : "Untitled Request")}
            </h1>
          </div>

          {/* 4px progress rail ("Approval · step X of Y") */}
          <div className="flex flex-col gap-1.5 w-full max-w-sm mt-3">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground">
              <span>Approval</span>
              <span>step {currentStepNumber} of {totalStepsNumber}</span>
            </div>
            <div className="h-1 bg-surface-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500 rounded-full"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area - pb-32 matching bottom padding so action bar covers nothing */}
      <div className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-6 pb-32">

        {/* TASK 1: Essentials Strip (five facts) */}
        <EssentialsStrip items={essentials} className="mb-6" />
        {summaryData?.vendors && (summaryData.vendors.names.length > 0 || summaryData.vendors.ignoredText) && (
          <div className="mb-6 rounded-xl border bg-card p-4"><RequestVendorNames vendors={summaryData.vendors} /></div>
        )}

        {/* TASK 4: Lock sentence per Section 4.5 */}
        {isCurrentLineHandedOver && (
          <div className="mb-6 p-4 bg-surface-2 rounded-lg border border-border text-text-secondary text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>Approved by HR. Changes after approval are not part of this request.</span>
          </div>
        )}

        {/* Universal Approval Engine Panel for this requisition line */}
        <div className="mb-8">
          {requestedLine && (
            <h2 className="mb-3 break-words text-base font-semibold">
              Decision for line {requestedLine.lineNo}
              {(requestedLine.roleText || requestedLine.designation?.name) && ` · ${requestedLine.roleText || requestedLine.designation?.name}`}
            </h2>
          )}
          {hasMultipleLines && !requestedLine && (
            <div className="mb-4 flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="min-w-[160px] justify-between min-h-[44px] text-xs font-medium cursor-pointer">
                    <span>{selectedLineId === "all" ? "All lines" : `Line ${currentLine.lineNo}`}</span>
                    <ChevronDown className="w-4 h-4 opacity-60 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                  <DropdownMenuItem onClick={() => setSelectedLineId("all")}>
                    All lines
                  </DropdownMenuItem>
                  {request.lines.map((l, lIdx) => (
                    <DropdownMenuItem key={l.lineId || `line-${l.lineNo || lIdx}`} onClick={() => setSelectedLineId(l.lineId || "")}>
                      Line {l.lineNo} ({l.roleText || l.designation?.name || l.grade?.code || "Line"})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          <ApprovalPanel
            key={currentLine.lineId || String(requestIdParam)}
            id="approval-panel"
            subjectType="REQUISITION_LINE"
            subjectId={currentLine.lineId || String(requestIdParam)}
            requisitionId={requestedLine ? undefined : request.id || String(requestIdParam)}
            autoFocusComment={isReviewMode}
            onDecisionComplete={() => {
              if (requestIdParam) {
                requestsApi.summary(String(requestIdParam)).then(setSummaryData).catch(() => { });
              }
            }}
          />
        </div>

        {/* TASK 2: Tabs */}
        <div className="border-b border-border/50 mb-6 flex gap-6 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors",
                activeTab === t.id
                  ? "border-primary text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TASK 2: Tab Content (Strictly only the active tab renders) */}
        <div className="min-h-[350px]">
          {activeTab === "vendors" && requestIdParam && <RequestSourcing id={requestIdParam} lines={sourcingLines} />}
          {activeTab === "lines" && (
            <div className="space-y-4">
              {request.lines.map((line) => {
                const isLineLocked = line.status === "HR_APPROVED";
                const hasOpenAmendment = Boolean((line as any).hasOpenAmendment || (line as any).openAmendmentId || (line as any).amendmentId);
                const amendmentId = (line as any).openAmendmentId || (line as any).amendmentId || "amend-01";
                const sentBackComment = line.history?.slice(-1)[0]?.comment;

                return (
                  <LineCard
                    key={line.lineId || line.lineNo}
                    lineNo={line.lineNo}
                    title={line.roleText || line.designation?.name || `Line ${line.lineNo}`}
                    deploymentName={line.deployment?.name || "Deployment"}
                    gradeCode={line.grade?.code || "—"}
                    numberOfPositions={line.numberOfPositions || 1}
                    estimate={line.budget?.estimate || 0}
                    periodLabel={`${(line.engagement || { months: 12 }).months} months`}
                    over={line.budget?.over}
                    isLocked={isLineLocked}
                    sentBackReason={line.status === "SENT_BACK" ? (sentBackComment || "Job grade G5 does not match the candidate salary expectation. Please align with grade benchmarks.") : undefined}
                    amendmentHref={hasOpenAmendment ? `/app/requests/${request.id}/amendments/${amendmentId}` : undefined}
                    onEdit={!isLineLocked && (summaryData?.nextAction?.code === "CONTINUE_DRAFT" || summaryData?.nextAction?.code === "REVISE_AND_RESUBMIT" || request.status === "DRAFT") ? () => {
                      setEditingLine(line);
                      setIsEditing(true);
                    } : undefined}
                  />
                );
              })}
            </div>
          )}

          {activeTab === "approvals" && (
            <div className="bg-surface rounded-lg border border-border p-6 space-y-4">
              <h3 className="font-bold text-base text-foreground">Approval Chain Status</h3>
              <div className="space-y-3">
                {displayRoute.map((step: any, idx) => (
                  <div key={`${step.stage || step.label || idx}-${idx}`} className="flex items-center justify-between p-3.5 rounded-lg bg-surface-2 border border-border/50">
                    <div>
                      <div className="font-semibold text-sm text-foreground">{step.label || step.stage}</div>
                      <div className="text-xs text-text-secondary mt-0.5">
                        {step.user?.name || "Pending resolution"} {step.user?.role ? `· ${step.user.role}` : ""}
                      </div>
                      {step.rejectionConsequence && (
                        <div className="text-[11px] text-text-muted mt-1">{step.rejectionConsequence}</div>
                      )}
                    </div>
                    <span className={cn(
                      "text-xs px-2.5 py-1 rounded-full font-medium",
                      step.state === "DONE" && "bg-success/15 text-success",
                      step.state === "CURRENT" && "bg-primary/15 text-primary ring-1 ring-primary/30",
                      step.state === "NOT_REQUIRED" && "bg-muted text-text-muted",
                      step.state === "UPCOMING" && "bg-surface text-text-secondary border border-border"
                    )}>
                      {step.state === "DONE" ? "Completed" : step.state === "CURRENT" ? "Pending Decision" : step.state === "NOT_REQUIRED" ? "Not Required" : "Upcoming"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "budget" && (
            <div className="bg-surface rounded-lg border border-border p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-foreground">Budget Breakdown</h3>
                <span className="text-xs text-text-secondary">Funding: {currentLine.fundingRoute?.label || "Budgeted"}</span>
              </div>
              <BudgetMeter
                committed={currentLine.budget?.committed || 0}
                thisLine={currentLine.budget?.estimate || 0}
                available={currentLine.budget?.available || 0}
                over={currentLine.budget?.over}
                overBy={currentLine.budget?.overBy}
                budgetLineName={currentLine.budget?.lineName || "Department Budget Line"}
              />
              {currentLine.budget?.over && (
                <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-sm text-warning-strong flex items-start gap-2">
                  <FlagBadge />
                  <span>
                    Over the available budget by AED {((currentLine.budget?.overBy || 0) / 100).toLocaleString()}. You can still send this. It will be flagged for review.
                  </span>
                </div>
              )}
            </div>
          )}

          {activeTab === "positions" && isDeptApproved && (
            <PositionsTab request={request} personaRole={personaRole} />
          )}

          {activeTab === "documents" && (
            <div className="p-6 border rounded-lg bg-surface space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-bold text-base text-foreground">Documents</h3>
                <Link
                  href={`/app/requests/${request.id}/documents`}
                  className="text-primary font-semibold text-sm hover:underline flex items-center gap-1"
                >
                  Manage documents <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                </Link>
              </div>
              <ul className="space-y-3">
                <li className="flex justify-between items-center bg-surface-2 p-3 rounded-lg border border-border/50">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="font-medium text-sm text-foreground">Job_Description_FY26.pdf</span>
                  </div>
                  <span className="text-xs text-text-secondary">Added Sep 01, 2026</span>
                </li>
                <li className="flex justify-between items-center bg-surface-2 p-3 rounded-lg border border-border/50">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="font-medium text-sm text-foreground">Org_Chart_Justification.pdf</span>
                  </div>
                  <span className="text-xs text-text-secondary">Added Sep 01, 2026</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link href={`/app/requests/${request.id}/documents`} className="text-primary font-semibold text-sm hover:underline">
                  Open full document manager →
                </Link>
              </div>
            </div>
          )}

          {activeTab === "history" && (
            <div className="p-6 border rounded-lg bg-surface space-y-4">
              <h3 className="font-bold text-base border-b pb-3 text-foreground">History</h3>
              <div className="space-y-4">
                {(currentLine.history && currentLine.history.length > 0) ? (
                  currentLine.history.map((evt, idx) => (
                    <div key={evt.id || `${evt.at || evt.timestamp || idx}-${idx}`} className="flex gap-4 p-3.5 rounded-lg bg-surface-2 border border-border/50">
                      <History className="w-4 h-4 text-text-muted shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-foreground">
                          {evt.byName} <span className="text-xs font-normal text-text-secondary">({evt.byRole})</span>
                        </div>
                        <div className="text-xs text-text-secondary">
                          Transitioned from {evt.from || "Draft"} to {evt.to}
                        </div>
                        {evt.comment && (
                          <div className="text-xs bg-surface p-2.5 rounded border border-border/40 text-text-primary mt-1">
                            "{evt.comment}"
                          </div>
                        )}
                        <div className="text-[11px] text-text-muted">{evt.at}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-text-secondary">No audit entries recorded for this line yet.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Action Bar (Driven strictly by nextAction & secondaryActions, no role/status in React) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur border-t border-border p-4 shadow-lg">
        <div className="max-w-[1280px] mx-auto w-full flex items-center justify-between gap-4">
          {/* Withdraw on left with always-visible note beside it */}
          <div className="flex items-center gap-4">
            {(summaryData?.secondaryActions || request.secondaryActions)?.some((a: any) => a.code === "WITHDRAW") && (
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  className="min-h-[44px] text-danger border-danger/40 hover:bg-danger/10 hover:text-danger cursor-pointer"
                  onClick={(event) => { setDecisionAnchor(event.currentTarget); setIsWithdrawing(true); }}
                >
                  Withdraw
                </Button>
                <span className="text-xs text-text-secondary max-w-[340px] leading-tight">
                  Withdrawing closes this line and releases any reserved funds. You can create a new request.
                </span>
              </div>
            )}
          </div>

          {/* Right side: NextActionButton */}
          <div className="flex items-center gap-3">
            <NextActionButton
              action={summaryData?.nextAction || request.nextAction || {
                code: "VIEW",
                label: "View",
                href: `/app/requests/${request.id}`,
                tone: "neutral",
              }}
              size="default"
              onClick={
                (summaryData?.nextAction?.code || request.nextAction?.code) === "REVIEW_AND_APPROVE"
                  ? () => {
                    const panel = document.getElementById("approval-panel");
                    if (panel) panel.scrollIntoView({ behavior: "smooth" });
                    const commentBox = document.getElementById("approval-comment-textarea");
                    if (commentBox) (commentBox as HTMLElement).focus();
                  }
                  : undefined
              }
            />
          </div>
        </div>
      </div>

      {/* Withdraw Confirmation Dialog (Confirms once per TASK 3) */}
      <AlertDialog anchor={decisionAnchor} open={isWithdrawing} onOpenChange={setIsWithdrawing}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw request</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>Withdrawing closes this line and releases any reserved funds. You can create a new request.
            </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button variant="outline" onClick={() => setIsWithdrawing(false)}>
              Cancel
            </Button></AlertDialogCancel>
            <Button
              variant="outline"
              className="text-danger border-danger hover:bg-danger/10 text-destructive-foreground hover:text-danger"
              onClick={async () => {
                setIsWithdrawing(false);
                await withdrawMutation.withdraw({
                  requestId: request.requestId || request.id,
                  lineId: currentLine.lineId
                });
              }}
            >
              Confirm withdraw
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Decision confirmation dialog for Approvers */}
      <AlertDialog anchor={decisionAnchor} open={isApproving} onOpenChange={setIsApproving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>Are you sure you want to approve Line {currentLine.lineNo}?
            </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button variant="outline" onClick={() => setIsApproving(false)}>
              Cancel
            </Button></AlertDialogCancel>
            <Button
              variant="primary"
              onClick={async () => {
                setIsApproving(false);
                await decisionMutation.decide({
                  lineId: currentLine.lineId || "",
                  action: "APPROVE",
                  idempotencyKey: `dec-${Date.now()}`,
                  currentGate: (personaRole === "HOD" ? "HOD" : personaRole === "Line Manager" ? "LINE_MANAGER" : "HR") as any
                });
              }}
            >
              Approve
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Line Drawer for Editing / Resending per TASK 4 */}
      <LineDrawer
        isOpen={isEditing}
        onClose={() => {
          setIsEditing(false);
          setEditingLine(null);
        }}
        line={editingLine || currentLine}
        onSaveLine={async (updated) => {
          const target = editingLine || currentLine;
          if (target && (target.status === "SENT_BACK" || target.status === "RETURNED_BY_HR")) {
            await resendMutation.resend({
              requestId: request.requestId || request.id,
              lineId: target.lineId || "",
              updatedLine: updated,
              originalSnapshot: target,
            });
          } else {
            // Normal update in demo store
            const cloned = JSON.parse(JSON.stringify(request));
            const idx = cloned.lines.findIndex((l: any) => l.lineId === updated.lineId);
            if (idx >= 0) {
              cloned.lines[idx] = updated;
              cloned.status = deriveRequestStatus(cloned.lines);
              useRequisitionDemoStore.getState().updateRequisition(cloned.id, cloned);
            }
          }
          setIsEditing(false);
          setEditingLine(null);
        }}
        requestTitle={request.title}
        departmentId={request.role?.orgUnit?.id}
      />
    </div>
  );
}
