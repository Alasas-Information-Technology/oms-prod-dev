"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Coins,
  FileText,
  Globe,
  Home,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PageBarActions,
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { DEPLOYMENT_MODELS, JOB_TITLES } from "./requisitions.data";
import {
  generateRequisitionNo,
  getRequisition,
  saveDraft,
  submitForDeptApproval,
} from "./requisitions.mock";
import {
  getStatusLabel,
  isReturnedStatus,
} from "./requisitions.rules";
import {
  Requisition,
  RequisitionStatus,
} from "./requisitions.types";
import { useRequisitionRole } from "./requisition-role.context";

// ============================================================================
// STEPPER STAGE DEFINITION (Top of New Requisition Flow)
// ============================================================================
interface WorkflowStep {
  id: number;
  label: string;
  subtitle: string;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  { id: 1, label: "Request", subtitle: "Steps 1 & 2 · Headcount & budget" },
  { id: 2, label: "Department approval", subtitle: "Stage 1 · Department Head authorization" },
  { id: 3, label: "Position details", subtitle: "Stage 2 · Role & sourcing specifications" },
  { id: 4, label: "HR approval", subtitle: "Final · HR endorsement & onboarding" },
];

interface CreateRequisitionWorkspaceProps {
  initialRequisitionId?: string;
}

export function CreateRequisitionWorkspace(props: CreateRequisitionWorkspaceProps = {}) {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-xs text-muted-foreground flex items-center justify-center min-h-[300px]">
          Loading requisition workspace...
        </div>
      }
    >
      <CreateRequisitionWorkspaceInner {...props} />
    </React.Suspense>
  );
}

function CreateRequisitionWorkspaceInner({
  initialRequisitionId,
}: CreateRequisitionWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { actorName, currentPersona } = useRequisitionRole();

  // Target requisition ID from prop, search param, or active draft storage
  const paramId = initialRequisitionId || searchParams.get("id");

  // Requisition record & metadata
  const [requisition, setRequisition] = React.useState<Requisition | null>(null);
  const [requisitionId, setRequisitionId] = React.useState<string>("");
  const [requisitionNo, setRequisitionNo] = React.useState<string>("");
  const [status, setStatus] = React.useState<RequisitionStatus>("DRAFT");
  const [requestorName, setRequestorName] = React.useState<string>("");
  const [orgUnitName, setOrgUnitName] = React.useState<string>("");
  const [hodComment, setHodComment] = React.useState<string | null>(null);

  // ============================================================================
  // THE 4 CORE FIELDS FOR STEPS 1 & 2
  // 1. Number of employees (whole number input, min 1, max 50, required)
  // 2. Job title (select / searchable from mock job titles, required)
  // 3. Mode of deployment (select from mock deployment models, required)
  // 4. Estimated budget in AED (currency input, > 0, required)
  // ============================================================================
  const [employeesInput, setEmployeesInput] = React.useState<string>("1");
  const [jobTitle, setJobTitle] = React.useState<string>("");
  const [deploymentModel, setDeploymentModel] = React.useState<string>("");
  const [budgetNumeric, setBudgetNumeric] = React.useState<number>(0);
  const [budgetDisplay, setBudgetDisplay] = React.useState<string>("");

  // Searchable select popover state for Job Title
  const [jobTitlePopoverOpen, setJobTitlePopoverOpen] = React.useState(false);
  const [jobTitleSearch, setJobTitleSearch] = React.useState("");

  // Confirmation submission modal & loading states
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);

  // Field touch tracking for inline error messages
  const [touched, setTouched] = React.useState({
    employees: false,
    jobTitle: false,
    deploymentModel: false,
    budget: false,
  });

  // ============================================================================
  // LOAD REQUISITION FROM LOCAL STORAGE / MOCK SERVICE
  // ============================================================================
  React.useEffect(() => {
    let isMounted = true;

    async function initializeRequisition() {
      // 1. Determine effective ID: from prop, query param, or active draft in localStorage
      let targetId = paramId;
      if (!targetId && typeof window !== "undefined") {
        targetId = localStorage.getItem("oms_active_draft_id");
      }

      if (targetId) {
        const found = await getRequisition(targetId);
        if (found && isMounted) {
          setRequisition(found);
          setRequisitionId(found.id);
          setRequisitionNo(found.requisitionNo);
          setStatus(found.status);
          setRequestorName(found.requestorName || actorName);
          setOrgUnitName(found.orgUnitName || currentPersona.department);

          // Populate the 4 fields
          setEmployeesInput(String(found.numberOfEmployees || 1));
          setJobTitle(found.jobTitle || "");
          setDeploymentModel(found.deploymentModel || "");
          if (found.estimatedBudget) {
            setBudgetNumeric(found.estimatedBudget);
            setBudgetDisplay(found.estimatedBudget.toLocaleString("en-US"));
          }

          // Extract HOD comment if returned
          if (found.status === "RETURNED_BY_DEPT") {
            const deptApproval = found.approvals?.find(
              (a) => a.stage === "DEPARTMENT"
            );
            const returnEvent = found.statusEvents
              ?.slice()
              .reverse()
              .find((e) => e.toStatus === "RETURNED_BY_DEPT");
            setHodComment(deptApproval?.comment || returnEvent?.comment || "Please adjust the salary band and update details before resubmitting.");
          }
          return;
        }
      }

      // If no existing requisition found, start fresh
      if (isMounted) {
        const freshNo = generateRequisitionNo();
        const freshId = `req-${Date.now()}`;
        setRequisitionId(freshId);
        setRequisitionNo(freshNo);
        setStatus("DRAFT");
        setRequestorName(actorName || "Mariam Al Mansoori");
        setOrgUnitName(currentPersona.department || "Digital Security");
        setEmployeesInput("1");
        setJobTitle("");
        setDeploymentModel("");
        setBudgetNumeric(0);
        setBudgetDisplay("");
      }
    }

    initializeRequisition();
    return () => {
      isMounted = false;
    };
  }, [paramId, actorName, currentPersona]);

  // ============================================================================
  // FORM VALIDATION & INLINE ERRORS
  // ============================================================================
  const parsedEmployees = parseInt(employeesInput, 10);
  const isEmployeesValid =
    !isNaN(parsedEmployees) &&
    parsedEmployees >= 1 &&
    parsedEmployees <= 50 &&
    String(parsedEmployees) === employeesInput.trim();

  const isJobTitleValid = Boolean(jobTitle && jobTitle.trim().length > 0);
  const isDeploymentModelValid = Boolean(deploymentModel && deploymentModel.trim().length > 0);
  const isBudgetValid = budgetNumeric > 0;

  const isFormValid =
    isEmployeesValid && isJobTitleValid && isDeploymentModelValid && isBudgetValid;

  // Inline error strings
  const employeesError = React.useMemo(() => {
    if (!touched.employees) return null;
    if (!employeesInput || employeesInput.trim() === "") {
      return "Number of employees is required.";
    }
    if (!isEmployeesValid) {
      return "Number of employees must be a whole number between 1 and 50.";
    }
    return null;
  }, [touched.employees, employeesInput, isEmployeesValid]);

  const jobTitleError = React.useMemo(() => {
    if (!touched.jobTitle) return null;
    if (!isJobTitleValid) {
      return "Job title is required.";
    }
    return null;
  }, [touched.jobTitle, isJobTitleValid]);

  const deploymentModelError = React.useMemo(() => {
    if (!touched.deploymentModel) return null;
    if (!isDeploymentModelValid) {
      return "Mode of deployment is required.";
    }
    return null;
  }, [touched.deploymentModel, isDeploymentModelValid]);

  const budgetError = React.useMemo(() => {
    if (!touched.budget) return null;
    if (!isBudgetValid) {
      return "Estimated budget must be greater than 0 AED.";
    }
    return null;
  }, [touched.budget, isBudgetValid]);

  // Read-only condition: Editable ONLY when DRAFT or RETURNED_BY_DEPT
  const isEditable = status === "DRAFT" || status === "RETURNED_BY_DEPT";

  // Stepper state computation based on current status
  const currentStepId = React.useMemo(() => {
    switch (status) {
      case "DRAFT":
      case "RETURNED_BY_DEPT":
        return 1;
      case "PENDING_DEPT_APPROVAL":
        return 2;
      case "DEPT_APPROVED":
        return 3;
      case "PENDING_HR_APPROVAL":
        return 4;
      case "HR_APPROVED":
      case "RETURNED_BY_HR":
      case "REJECTED_BY_DEPT":
      case "REJECTED_BY_HR":
        return 4;
      default:
        return 1;
    }
  }, [status]);

  // ============================================================================
  // INPUT HANDLERS
  // ============================================================================
  const handleEmployeesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, employees: true }));
    const raw = e.target.value;
    // Allow empty during typing or clean integers
    setEmployeesInput(raw);
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, budget: true }));
    const raw = e.target.value.replace(/[^0-9]/g, "");
    if (!raw) {
      setBudgetNumeric(0);
      setBudgetDisplay("");
      return;
    }
    const num = parseInt(raw, 10);
    setBudgetNumeric(num);
    setBudgetDisplay(num.toLocaleString("en-US"));
  };

  // Filtered job titles for searchable popover
  const filteredJobTitles = React.useMemo(() => {
    if (!jobTitleSearch.trim()) return JOB_TITLES;
    const q = jobTitleSearch.toLowerCase();
    return JOB_TITLES.filter((t) => t.toLowerCase().includes(q));
  }, [jobTitleSearch]);

  // ============================================================================
  // ACTIONS: SAVE DRAFT
  // ============================================================================
  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const saved = await saveDraft({
        id: requisitionId || undefined,
        requisitionNo: requisitionNo || undefined,
        numberOfEmployees: isEmployeesValid ? parsedEmployees : 1,
        jobTitle: jobTitle || "Untitled Position",
        deploymentModel: deploymentModel || "Onsite",
        estimatedBudget: budgetNumeric,
        requestorName: requestorName || actorName,
        orgUnitName: orgUnitName || currentPersona.department,
        status: "DRAFT",
      });

      setRequisition(saved);
      setRequisitionId(saved.id);
      setRequisitionNo(saved.requisitionNo);
      setStatus("DRAFT");

      // Remember active draft so page refresh keeps it
      if (typeof window !== "undefined") {
        localStorage.setItem("oms_active_draft_id", saved.id);
        const url = new URL(window.location.href);
        url.searchParams.set("id", saved.id);
        window.history.replaceState({}, "", url.toString());
      }

      toast.success(`Draft ${saved.requisitionNo} saved successfully!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save draft");
    } finally {
      setIsSavingDraft(false);
    }
  };

  // ============================================================================
  // ACTIONS: SUBMIT FOR DEPARTMENT APPROVAL
  // ============================================================================
  const handleOpenSubmitConfirm = () => {
    // Mark all as touched to trigger any inline errors if incomplete
    setTouched({
      employees: true,
      jobTitle: true,
      deploymentModel: true,
      budget: true,
    });

    if (!isFormValid) {
      toast.error("Please correct the errors in the form before submitting.");
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    try {
      // 1. Ensure draft is saved first
      const draftRecord = await saveDraft({
        id: requisitionId || undefined,
        requisitionNo: requisitionNo || undefined,
        numberOfEmployees: parsedEmployees,
        jobTitle,
        deploymentModel,
        estimatedBudget: budgetNumeric,
        requestorName: requestorName || actorName,
        orgUnitName: orgUnitName || currentPersona.department,
        status: isReturnedStatus(status) ? status : "DRAFT",
      });

      // 2. Submit for Department Head approval
      const submitted = await submitForDeptApproval(draftRecord.id, {
        numberOfEmployees: parsedEmployees,
        jobTitle,
        deploymentModel,
        estimatedBudget: budgetNumeric,
      });

      setRequisition(submitted);
      setStatus(submitted.status);
      setShowConfirmModal(false);

      // Clear active draft indicator since this requisition is now submitted
      if (typeof window !== "undefined") {
        localStorage.removeItem("oms_active_draft_id");
      }

      toast.success(
        `Requisition ${submitted.requisitionNo} submitted for Department Approval!`
      );

      // Navigate to the requisition detail page
      router.push(`/app/requests/${submitted.id}`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to submit requisition");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Page Bar Breadcrumbs
  const breadcrumbs = React.useMemo(
    () => [
      { label: "My Requests", href: "/app/requests/mine" },
      { label: "Request", isCurrent: true },
    ],
    []
  );

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans select-none pb-12">
      <PageBarActions>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground rounded-md"
          onClick={() => router.push("/app/requests/mine")}
        >
          <ArrowLeft className="size-3.5" />
          Back to My Requests
        </Button>
      </PageBarActions>

      <PageBarBreadcrumbs crumbs={breadcrumbs} />

      <main className="flex-1 w-full max-w-[1540px] mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* ========================================================================= */}
        {/* PAGE HEADER */}
        {/* ========================================================================= */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/40 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Request
              </h1>
              <Badge variant="outline" className="text-xs font-mono font-medium bg-muted/40 px-2 py-0.5">
                {requisitionNo || "REQ-2026-####"}
              </Badge>
              <StatusBadge status={status} />
            </div>
            <p className="text-xs text-muted-foreground">
              {isEditable
                ? "Steps 1 & 2 · Define headcount volume, target role, engagement model, and budget allocation."
                : `This requisition is currently ${getStatusLabel(status)}. Form is rendered in read-only mode.`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[11px] font-normal gap-1 px-2.5 py-1">
              <User className="size-3 text-muted-foreground" />
              <span>{requestorName || actorName}</span>
              <span className="text-muted-foreground/60">·</span>
              <span className="text-muted-foreground">{orgUnitName || currentPersona.department}</span>
            </Badge>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STEPPER: Request · Department approval · Position details · HR approval */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {WORKFLOW_STEPS.map((step) => {
            const isCompleted = step.id < currentStepId || status === "HR_APPROVED";
            const isCurrent = step.id === currentStepId && status !== "HR_APPROVED";

            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border text-left transition-all",
                  isCurrent
                    ? "bg-primary/10 border-primary shadow-xs ring-1 ring-primary/20"
                    : isCompleted
                    ? "bg-card border-border/70"
                    : "bg-muted/20 border-border/40 text-muted-foreground"
                )}
              >
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : isCompleted
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40"
                      : "bg-muted text-muted-foreground border border-border/60"
                  )}
                >
                  {isCompleted ? <Check className="size-3.5 stroke-[2.5]" /> : step.id}
                </div>
                <div className="min-w-0">
                  <div
                    className={cn(
                      "text-xs font-semibold leading-tight truncate",
                      isCurrent
                        ? "text-primary font-bold"
                        : isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {step.label}
                  </div>
                  <div className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                    {step.subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* NOTICE: SHOWN PROMINENTLY WHEN RETURNED_BY_DEPT */}
        {/* ========================================================================= */}
        {status === "RETURNED_BY_DEPT" && (
          <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4 md:p-5 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-sm">
              <RotateCcw className="size-4.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Returned by Department Head for Revision</span>
            </div>
            <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed pl-6.5">
              {hodComment ||
                "Please adjust the salary band and attach updated certifications before resubmitting."}
            </p>
            <div className="pl-6.5 pt-1 text-[11px] text-amber-700 dark:text-amber-300 font-medium">
              Review the feedback above, update the four requisition fields below, and click &ldquo;Resubmit for Department Approval&rdquo;.
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* READ ONLY NOTICE (When status is locked) */}
        {/* ========================================================================= */}
        {!isEditable && (
          <div className="rounded-lg border border-border/60 bg-muted/30 p-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Clock3 className="size-4 text-primary shrink-0" />
              <span>
                This requisition is in <strong>{getStatusLabel(status)}</strong> status. Editing is locked while awaiting review or next stage processing.
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7"
              onClick={() => router.push("/app/requests/mine")}
            >
              View My Requests
            </Button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MAIN TWO-COLUMN CONTENT AREA */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Form Fields (in exact order 1..4) */}
          <div className="space-y-6 lg:col-span-7 xl:col-span-8">
            <div className="rounded-lg border border-border/60 bg-card p-5 md:p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div className="flex items-center gap-2">
                  <Briefcase className="size-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">
                    Requisition Parameters
                  </h2>
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {isEditable ? "All 4 fields required" : "Locked for review"}
                </span>
              </div>

              <div className="space-y-5">
                {/* ------------------------------------------------------------- */}
                {/* FIELD 1: Number of employees (min 1, max 50, whole number) */}
                {/* ------------------------------------------------------------- */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="num-employees" className="text-xs font-semibold text-foreground">
                      1. Number of employees <span className="text-destructive">*</span>
                    </Label>
                    <span className="text-[11px] text-muted-foreground">Min 1 · Max 50</span>
                  </div>
                  <Input
                    id="num-employees"
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    disabled={!isEditable}
                    placeholder="e.g. 1"
                    value={employeesInput}
                    onChange={handleEmployeesChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, employees: true }))}
                    className={cn(
                      "tabular-nums text-sm",
                      employeesError && "border-destructive focus-visible:ring-destructive/30"
                    )}
                  />
                  {employeesError && (
                    <p className="text-[11px] font-medium text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="size-3 shrink-0" />
                      {employeesError}
                    </p>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* FIELD 2: Job title (select / searchable from mock job titles) */}
                {/* ------------------------------------------------------------- */}
                <div className="space-y-1.5">
                  <Label htmlFor="job-title-trigger" className="text-xs font-semibold text-foreground">
                    2. Job title <span className="text-destructive">*</span>
                  </Label>

                  {isEditable ? (
                    <Popover open={jobTitlePopoverOpen} onOpenChange={setJobTitlePopoverOpen}>
                      <PopoverTrigger asChild>
                        <button
                          id="job-title-trigger"
                          type="button"
                          className={cn(
                            "flex w-full items-center justify-between rounded-md border bg-surface-2 px-3.5 py-2.5 text-xs text-left transition-colors outline-none",
                            "border-border/80 shadow-2xs hover:border-border focus:ring-1 focus:ring-primary min-h-[44px]",
                            jobTitle ? "text-foreground font-medium" : "text-muted-foreground",
                            jobTitleError && "border-destructive"
                          )}
                        >
                          <span className="truncate">
                            {jobTitle || "Select or search job title..."}
                          </span>
                          <ChevronDown className="size-3.5 text-muted-foreground shrink-0 ml-2 opacity-70" />
                        </button>
                      </PopoverTrigger>

                      <PopoverContent className="w-[420px] p-2 bg-popover text-popover-foreground shadow-lg border border-border" align="start">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 px-2 pb-2 border-b border-border/50">
                            <Search className="size-3.5 text-muted-foreground shrink-0" />
                            <input
                              type="text"
                              placeholder="Search 12 available roles..."
                              value={jobTitleSearch}
                              onChange={(e) => setJobTitleSearch(e.target.value)}
                              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
                              autoFocus
                            />
                            {jobTitleSearch && (
                              <button
                                type="button"
                                onClick={() => setJobTitleSearch("")}
                                className="text-muted-foreground hover:text-foreground text-[10px]"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          <div className="max-h-[260px] overflow-y-auto space-y-1 pr-1">
                            {filteredJobTitles.length > 0 ? (
                              filteredJobTitles.map((title) => {
                                const isSelected = jobTitle === title;
                                return (
                                  <button
                                    key={title}
                                    type="button"
                                    onClick={() => {
                                      setJobTitle(title);
                                      setTouched((prev) => ({ ...prev, jobTitle: true }));
                                      setJobTitlePopoverOpen(false);
                                    }}
                                    className={cn(
                                      "w-full flex items-center justify-between text-left px-2.5 py-2 rounded-md text-xs transition-colors",
                                      isSelected
                                        ? "bg-primary text-primary-foreground font-semibold"
                                        : "hover:bg-muted text-foreground"
                                    )}
                                  >
                                    <span className="truncate">{title}</span>
                                    {isSelected && <Check className="size-3.5 shrink-0 ml-2" />}
                                  </button>
                                );
                              })
                            ) : (
                              <div className="p-3 text-center text-xs text-muted-foreground">
                                No job titles found matching &ldquo;{jobTitleSearch}&rdquo;
                              </div>
                            )}
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  ) : (
                    <Input
                      disabled
                      value={jobTitle || "—"}
                      className="text-sm bg-muted/30"
                    />
                  )}

                  {jobTitleError && (
                    <p className="text-[11px] font-medium text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="size-3 shrink-0" />
                      {jobTitleError}
                    </p>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* FIELD 3: Mode of deployment (select fed from mock deployment) */}
                {/* ------------------------------------------------------------- */}
                <div className="space-y-1.5">
                  <Label htmlFor="mode-deployment" className="text-xs font-semibold text-foreground">
                    3. Mode of deployment <span className="text-destructive">*</span>
                  </Label>

                  {isEditable ? (
                    <Select
                      value={deploymentModel}
                      onValueChange={(val) => {
                        setDeploymentModel(val);
                        setTouched((prev) => ({ ...prev, deploymentModel: true }));
                      }}
                    >
                      <SelectTrigger
                        id="mode-deployment"
                        className={cn(
                          "w-full text-xs min-h-[44px]",
                          deploymentModelError && "border-destructive"
                        )}
                      >
                        <SelectValue placeholder="Select deployment model..." />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPLOYMENT_MODELS.map((model) => (
                          <SelectItem key={model} value={model} className="text-xs">
                            {model}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      disabled
                      value={deploymentModel || "—"}
                      className="text-sm bg-muted/30"
                    />
                  )}

                  {deploymentModelError && (
                    <p className="text-[11px] font-medium text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="size-3 shrink-0" />
                      {deploymentModelError}
                    </p>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* FIELD 4: Estimated budget in AED (currency input, > 0)        */}
                {/* ------------------------------------------------------------- */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="estimated-budget" className="text-xs font-semibold text-foreground">
                      4. Estimated budget (AED) <span className="text-destructive">*</span>
                    </Label>
                    <span className="text-[11px] text-muted-foreground">Currency in UAE Dirhams</span>
                  </div>

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground select-none pointer-events-none">
                      AED
                    </span>
                    <Input
                      id="estimated-budget"
                      type="text"
                      disabled={!isEditable}
                      placeholder="e.g. 450,000"
                      value={budgetDisplay}
                      onChange={handleBudgetChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, budget: true }))}
                      className={cn(
                        "pl-12 text-sm tabular-nums font-medium",
                        budgetError && "border-destructive focus-visible:ring-destructive/30"
                      )}
                    />
                  </div>

                  {budgetError && (
                    <p className="text-[11px] font-medium text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="size-3 shrink-0" />
                      {budgetError}
                    </p>
                  )}
                </div>
              </div>

              {/* Form Action Buttons (Save Draft & Submit) */}
              {isEditable && (
                <div className="pt-4 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSavingDraft || isSubmitting}
                    onClick={handleSaveDraft}
                    className="w-full sm:w-auto gap-1.5 text-xs rounded-md"
                  >
                    <Save className="size-3.5" />
                    {isSavingDraft ? "Saving..." : "Save draft"}
                  </Button>

                  <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      disabled={!isFormValid || isSubmitting}
                      onClick={handleOpenSubmitConfirm}
                      className="w-full sm:w-auto gap-1.5 text-xs rounded-md shadow-xs"
                    >
                      <Send className="size-3.5" />
                      {status === "RETURNED_BY_DEPT"
                        ? "Resubmit for department approval"
                        : "Submit for department approval"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ===================================================================== */}
          {/* RIGHT COLUMN: SMALL SUMMARY CARD (Updates live as user types)        */}
          {/* ===================================================================== */}
          <div className="space-y-4 lg:col-span-5 xl:col-span-4 sticky top-6">
            <div className="rounded-lg border border-border/70 bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Requisition Summary
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                    Live
                  </span>
                </div>
              </div>

              {/* 4 Summary Values */}
              <div className="space-y-3 divide-y divide-border/30 text-xs">
                {/* Employees */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Users className="size-3.5 text-primary/80" />
                    Employees
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {isEmployeesValid
                      ? `${parsedEmployees} ${parsedEmployees === 1 ? "employee" : "employees"}`
                      : "—"}
                  </span>
                </div>

                {/* Job Title */}
                <div className="flex items-start justify-between pt-3 gap-2">
                  <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                    <Briefcase className="size-3.5 text-primary/80" />
                    Job title
                  </span>
                  <span className="font-semibold text-foreground text-right truncate max-w-[200px]" title={jobTitle}>
                    {jobTitle || "—"}
                  </span>
                </div>

                {/* Deployment Mode */}
                <div className="flex items-center justify-between pt-3">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Globe className="size-3.5 text-primary/80" />
                    Deployment mode
                  </span>
                  <span className="font-semibold text-foreground">
                    {deploymentModel || "—"}
                  </span>
                </div>

                {/* Budget in AED */}
                <div className="flex items-center justify-between pt-3">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Coins className="size-3.5 text-primary/80" />
                    Budget (AED)
                  </span>
                  <span className="font-bold text-foreground tabular-nums text-sm">
                    {budgetNumeric > 0 ? `AED ${budgetNumeric.toLocaleString("en-US")}` : "—"}
                  </span>
                </div>
              </div>

              {/* Requisition Meta Footer */}
              <div className="pt-3 border-t border-border/40 text-[11px] text-muted-foreground space-y-1.5 bg-muted/20 -mx-5 -mb-5 p-4 rounded-b-lg">
                <div className="flex items-center justify-between">
                  <span>Requisition No:</span>
                  <span className="font-mono font-medium text-foreground">{requisitionNo}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Status:</span>
                  <StatusBadge status={status} />
                </div>
                <div className="flex items-center justify-between">
                  <span>Requestor:</span>
                  <span className="font-medium text-foreground">{requestorName || actorName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Department:</span>
                  <span className="text-foreground">{orgUnitName || currentPersona.department}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CONFIRMATION MODAL (Summarises the 4 values before department submission) */}
        {/* ========================================================================= */}
        <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="size-5 text-primary" />
                {status === "RETURNED_BY_DEPT"
                  ? "Confirm Resubmission for Department Approval"
                  : "Confirm Department Approval Submission"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Please verify the four requisition parameters below. Once submitted, this request will be routed directly to the Head of Department for authorization.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-border/70 bg-muted/30 p-4 space-y-2.5 text-xs my-2">
              <div className="flex items-center justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground font-medium">1. Number of employees</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {parsedEmployees} employee{parsedEmployees > 1 ? "s" : ""}
                </span>
              </div>

              <div className="flex items-start justify-between py-1 border-b border-border/40 gap-2">
                <span className="text-muted-foreground font-medium shrink-0">2. Job title</span>
                <span className="font-semibold text-foreground text-right truncate max-w-[240px]">
                  {jobTitle}
                </span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground font-medium">3. Mode of deployment</span>
                <span className="font-semibold text-foreground">
                  {deploymentModel}
                </span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground font-medium">4. Estimated budget</span>
                <span className="font-bold text-foreground tabular-nums text-sm">
                  AED {budgetNumeric.toLocaleString("en-US")}
                </span>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={isSubmitting}
                onClick={handleConfirmSubmit}
                className="text-xs gap-1.5"
              >
                <Send className="size-3.5" />
                {isSubmitting ? "Submitting..." : "Confirm & Submit"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>

      {/* ========================================================================= */}
      {/* LEGACY CREATE FIELDS (PRESERVED CODEBASE ARTIFACTS — HIDDEN FROM SCREEN) */}
      {/* ========================================================================= */}
      <LegacyPreservedFieldsComponent />
    </div>
  );
}

// Status badge helper component
function StatusBadge({ status }: { status: RequisitionStatus }) {
  switch (status) {
    case "DRAFT":
      return (
        <Badge variant="outline" className="text-[10.5px] border-border text-muted-foreground bg-muted/30">
          Draft
        </Badge>
      );
    case "PENDING_DEPT_APPROVAL":
      return (
        <Badge className="text-[10.5px] bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
          Pending Dept Approval
        </Badge>
      );
    case "RETURNED_BY_DEPT":
      return (
        <Badge className="text-[10.5px] bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30">
          Returned by Dept
        </Badge>
      );
    case "DEPT_APPROVED":
      return (
        <Badge className="text-[10.5px] bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30">
          Dept Approved
        </Badge>
      );
    case "PENDING_HR_APPROVAL":
      return (
        <Badge className="text-[10.5px] bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/30">
          Pending HR Approval
        </Badge>
      );
    case "HR_APPROVED":
      return (
        <Badge className="text-[10.5px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
          HR Approved
        </Badge>
      );
    case "REJECTED_BY_DEPT":
    case "REJECTED_BY_HR":
      return (
        <Badge className="text-[10.5px] bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
          Rejected
        </Badge>
      );
    case "RETURNED_BY_HR":
      return (
        <Badge className="text-[10.5px] bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30">
          Returned by HR
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-[10.5px]">
          {status}
        </Badge>
      );
  }
}

/**
 * ============================================================================
 * PRESERVED LEGACY FIELDS & STRUCTURES (DO NOT DELETE FROM CODEBASE)
 *
 * Per ground rules: "The old create fields that are no longer part of the flow
 * must not appear on this screen. Do not delete them from the codebase.
 * Tell me which ones you hid."
 *
 * All legacy states, mock datasets, and input components remain preserved here.
 * ============================================================================
 */
const LEGACY_DIEZ_DIRECTORY_OPTIONS = [
  "Tariq Al Suwaidi",
  "Hessa Al Shamsi",
  "Rashid Al Nuaimi",
  "Hamad Al Qassimi",
  "Maitha Al Falasi",
  "Zayed Al Hosani",
  "Ebrahim Al Tamimi",
  "Salem Al Zaabi",
  "Sheikha Al Qassimi",
  "Badr Al Rumaithi",
];

const LEGACY_BUDGETED_DATA = [
  { id: "b1", name: "Cybersecurity Services FY2026", available: "AED 850,000", allocated: 400000, period: "Pre-approved", checked: true },
  { id: "b2", name: "Digital Transformation FY2026", available: "AED 390,000", allocated: 220000, period: "Pre-approved", checked: true },
  { id: "b3", name: "Technology Operations FY2026", available: "AED 175,000", allocated: 0, period: "Pre-approved", checked: false },
];

const LEGACY_UNALLOCATED_DATA = [
  { id: "u1", name: "Department Contingency Reserve Pool", available: "AED 1,200,000", allocated: 620000, period: "Open Pool", checked: true },
  { id: "u2", name: "Unassigned Discretionary Capital", available: "AED 450,000", allocated: 0, period: "Open Pool", checked: false },
];

const LEGACY_UNBUDGETED_DATA = [
  { id: "ub1", name: "Off-Cycle Special Operational Funding", available: "AED 0 (Out of Budget)", allocated: 620000, period: "Special Request", checked: true },
];

function LegacyPreservedFieldsComponent() {
  // Preserved state containers
  const [_legacySalaryGrade, _setLegacySalaryGrade] = React.useState("G8");
  const [_legacyJobProfile, _setLegacyJobProfile] = React.useState("IT-SEC-004");
  const [_legacyJustification, _setLegacyJustification] = React.useState("");
  const [_legacySoftwareReqs, _setLegacySoftwareReqs] = React.useState("");
  const [_legacyHardwareReqs, _setLegacyHardwareReqs] = React.useState("");
  const [_legacyWorkLocation, _setLegacyWorkLocation] = React.useState<"diez" | "wfh" | "vendor" | "abroad">("diez");
  const [_legacyCandidateRoute, _setLegacyCandidateRoute] = React.useState<"unknown" | "known">("unknown");
  const [_legacyReportingManager, _setLegacyReportingManager] = React.useState<string[]>([]);
  const [_legacyInterviewers, _setLegacyInterviewers] = React.useState<string[]>([]);
  const [_legacyMainInterviewer, _setLegacyMainInterviewer] = React.useState<string[]>([]);
  const [_legacyWorkAssignees, _setLegacyWorkAssignees] = React.useState<string[]>([]);
  const [_legacyFundingRoute, _setLegacyFundingRoute] = React.useState<"budgeted" | "unallocated" | "unbudgeted">("budgeted");
  const [_legacyBudgetLines, _setLegacyBudgetLines] = React.useState(LEGACY_BUDGETED_DATA);
  const [_legacyAttachedFiles, _setLegacyAttachedFiles] = React.useState([
    { id: "f1", name: "Passport_Scan_Copy.pdf", category: "Passport Copy", size: "2.4 MB" },
    { id: "f2", name: "Emirates_ID_Front_Back.pdf", category: "Emirates ID", size: "1.8 MB" },
  ]);

  // Strictly hidden from rendering on active screen
  return null;
}
