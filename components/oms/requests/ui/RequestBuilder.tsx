"use client";

import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  NewRequisitionShell,
  AutosaveStatus,
} from "./NewRequisitionShell";
import { Step1Details, Step1ValidationErrors } from "./Step1Details";
import { Step2LinesWorkspace } from "./Step2LinesWorkspace";
import { Step3ReviewAndSend } from "./Step3ReviewAndSend";
import { DraftManagementModal } from "./DraftManagementModal";
import { localDraftRepository, isDraftEmpty } from "@/lib/requisition/repository";
import { isDateInFuture, requestReadiness } from "@/lib/requisition/services";
import { getBudgetLines, enrichRequestLines } from "@/lib/requisition/adapters";
import type { Request, BudgetLineOption } from "@/lib/requisition/types";
import { useRequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";

import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";

const AUTOSAVE_DEBOUNCE_MS = 800;

export function canContinueBuilder(step: number, linesCount: number): boolean {
  if (step === 1) return true;
  return linesCount > 0;
}

export function hasMeaningfulChange(req: Partial<Request>): boolean {
  return (
    (req.justification?.trim().length ?? 0) > 0 ||
    (req.lines?.length ?? 0) > 0 ||
    (req.title?.trim().length ?? 0) > 0 ||
    (req.engagementStart?.trim().length ?? 0) > 0 ||
    (req.engagementEnd?.trim().length ?? 0) > 0
  );
}

export interface RequestBuilderProps {
  initialRequest?: Partial<Request>;
}

function RequestBuilderInner({ initialRequest }: RequestBuilderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftIdParam = searchParams?.get("draft") || null;
  const { persona } = useRequisitionDevRole();
  const userId = persona?.id || "anonymous";

  // Step state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(new Set([1]));

  // Request State
  const [request, setRequest] = useState<Request>(() => ({
    id: initialRequest?.id || "",
    code: initialRequest?.code || initialRequest?.number || "",
    number: initialRequest?.code || initialRequest?.number || "",
    dateCreated: initialRequest?.dateCreated || format(new Date(), "yyyy-MM-dd"),
    justification: initialRequest?.justification || "",
    lines: initialRequest?.lines || [],
    version: initialRequest?.version || 1,
    updatedAt: initialRequest?.updatedAt || new Date().toISOString(),
    status: initialRequest?.status || "DRAFT",
    orgUnitName: initialRequest?.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)",
    departmentName: initialRequest?.departmentName || persona?.department || "Digital Security",
    fiscalYear: initialRequest?.fiscalYear || `FY${new Date().getFullYear()}`,
    requestorId: initialRequest?.requestorId || userId,
    requestorName: initialRequest?.requestorName || persona?.name || "Omar Tariq",
    title: initialRequest?.title || "",
    engagementStart: initialRequest?.engagementStart || "",
    engagementEnd: initialRequest?.engagementEnd || "",
  }));

  // Autosave & draft tracking
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedTime, setLastSavedTime] = useState<string>("");
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [isResuming, setIsResuming] = useState<boolean>(!!draftIdParam);
  const [isLoadingDraft, setIsLoadingDraft] = useState<boolean>(!!draftIdParam);
  const [isDraftNotFound, setIsDraftNotFound] = useState<boolean>(false);
  const [otherDrafts, setOtherDrafts] = useState<Request[]>([]);

  // Validation state
  const [errors, setErrors] = useState<Step1ValidationErrors>({});
  const [validationIssues, setValidationIssues] = useState<
    Array<{ message: string; fieldId?: string; step?: number; lineIndex?: number }>
  >([]);
  const [sameFundingRoute, setSameFundingRoute] = useState<boolean>(false);
  const [budgetLines, setBudgetLines] = useState<BudgetLineOption[]>([]);
  const [initialLineEditIndex, setInitialLineEditIndex] = useState<number | null>(null);

  // Modals
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [draftManagementOpen, setDraftManagementOpen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // References
  const isSavingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  const requestRef = useRef(request);

  // Load existing drafts for drafts banner
  const loadDraftsList = useCallback(async () => {
    try {
      const all = await localDraftRepository.list(userId);
      setOtherDrafts(all.filter((d) => d.id !== requestRef.current.id));
    } catch {
      // Ignore in mock/SSR
    }
  }, [userId]);

  useEffect(() => {
    loadDraftsList();
  }, [loadDraftsList]);

  // Load available budget lines
  useEffect(() => {
    let isMounted = true;
    getBudgetLines().then((lines) => {
      if (isMounted) setBudgetLines(lines);
    }).catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

  // Initialize draft on open or resume draft (§7: code is unique and assigned when form opens)
  useEffect(() => {
    let isMounted = true;

    if (draftIdParam) {
      localDraftRepository
        .get(draftIdParam, userId)
        .then(async (draft) => {
          if (draft && isMounted) {
            const enrichedLines = await enrichRequestLines(draft.lines || []);
            const enrichedDraft = { ...draft, lines: enrichedLines };
            setRequest(enrichedDraft);
            requestRef.current = enrichedDraft;
            setIsResuming(true);
            const resumeStep = (draft as any).savedStep || (draft.lines && draft.lines.length > 0 ? 2 : 1);
            setCurrentStep(resumeStep);
            setVisitedSteps(new Set(Array.from({ length: resumeStep }, (_, i) => i + 1)));
            setLastSavedTime(
              new Date(draft.updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            );
            setAutosaveStatus("saved");
            setIsDirty(false);
          } else if (isMounted) {
            setIsDraftNotFound(true);
          }
        })
        .catch(() => {
          if (isMounted) setIsDraftNotFound(true);
        })
        .finally(() => {
          if (isMounted) setIsLoadingDraft(false);
        });
    } else if (!initialRequest?.id && !requestRef.current.id) {
      // Create fresh draft immediately on open (§7)
      localDraftRepository
        .create(
          {
            orgUnitName: "Dubai Integrated Economic Zones (DIEZ)",
            departmentName: persona?.department || "Digital Security",
            fiscalYear: `FY${new Date().getFullYear()}`,
            requestorId: userId,
            requestorName: persona?.name || "Omar Tariq",
          },
          userId
        )
        .then((createdDraft) => {
          if (isMounted) {
            setRequest(createdDraft);
            requestRef.current = createdDraft;
            setLastSavedTime(
              new Date(createdDraft.updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            );
            setAutosaveStatus("saved");
            setIsDirty(false);
            loadDraftsList();
          }
        })
        .catch(() => { });
    }

    return () => {
      isMounted = false;
      // Discard empty draft on unmount (§7)
      const current = requestRef.current;
      if (current?.id && isDraftEmpty(current)) {
        localDraftRepository.discardIfEmpty(current.id, userId);
      }
    };
  }, [draftIdParam, userId, persona?.department, persona?.name, initialRequest?.id, loadDraftsList]);

  // Save implementation (concurrency-safe, double-click locked)
  const performSaveRef = useRef<((isManual?: boolean, targetRequest?: Request) => Promise<boolean>) | null>(null);

  const performSave = useCallback(
    async (isManual = false, targetRequest?: Request): Promise<boolean> => {
      if (isSavingRef.current) return false;
      const current = targetRequest || requestRef.current;
      if (!current.id) return false;

      (current as any).savedStep = currentStep;

      isSavingRef.current = true;
      setIsSavingDraft(true);
      setAutosaveStatus("saving");

      try {
        const savedDraft = await localDraftRepository.save(current, userId);

        requestRef.current = savedDraft;
        setRequest(savedDraft);
        setIsDirty(false);
        setHasConflict(false);
        retryCountRef.current = 0;

        const timeStr = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSavedTime(timeStr);
        setAutosaveStatus("saved");

        if (isManual) {
          toast.success("Draft saved");
        }

        loadDraftsList();
        return true;
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        if (errorMsg.includes("VERSION_CONFLICT")) {
          setHasConflict(true);
          setAutosaveStatus("error");
        } else {
          setAutosaveStatus("error");
          // Schedule exponential backoff retry (1s, 2s, 4s, ..., max 10s)
          const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 10000);
          retryCountRef.current += 1;
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            performSaveRef.current?.(false);
          }, delay);
        }
        return false;
      } finally {
        isSavingRef.current = false;
        setIsSavingDraft(false);
      }
    },
    [userId, loadDraftsList]
  );

  useEffect(() => {
    requestRef.current = request;
    performSaveRef.current = performSave;
  }, [request, performSave]);

  // Trigger autosave debounced (~800ms) on data changes
  const triggerDebouncedAutosave = useCallback(() => {
    setIsDirty(true);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSaveRef.current?.(false);
    }, AUTOSAVE_DEBOUNCE_MS);
  }, []);

  // Unsaved data leave prompt (registered ONLY when isDirty is true)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  // Update request state patch
  const handleUpdate = useCallback(
    (patch: Partial<Request>) => {
      const next = { ...requestRef.current, ...patch };
      requestRef.current = next;
      setRequest(next);

      // Clear inline errors as user modifies fields
      if (patch.justification !== undefined) {
        setErrors((e) => ({ ...e, justification: undefined }));
      }
      if (patch.dateCreated !== undefined) {
        setErrors((e) => ({ ...e, dateCreated: undefined }));
      }

      triggerDebouncedAutosave();
    },
    [triggerDebouncedAutosave]
  );

  // Field Blur Autosave & Inline Validation
  const handleBlurField = useCallback(
    (fieldName: string) => {
      // Trigger save on blur
      if (isDirty) {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        performSave(false);
      }

      // Inline validation for blurred field (never on initial entry)
      const current = requestRef.current;
      if (fieldName === "justification") {
        const trimmed = (current.justification || "").trim();
        if (trimmed.length > 0 && trimmed.length < 30) {
          setErrors((e) => ({
            ...e,
            justification: `Write at least 30 characters. You have ${trimmed.length}.`,
          }));
        } else if (trimmed.length > 500) {
          setErrors((e) => ({
            ...e,
            justification: "Justification must be 500 characters or fewer.",
          }));
        } else {
          setErrors((e) => ({ ...e, justification: undefined }));
        }
      } else if (fieldName === "dateCreated") {
        if (current.dateCreated && isDateInFuture(current.dateCreated)) {
          setErrors((e) => ({
            ...e,
            dateCreated: "Date created cannot be in the future.",
          }));
        } else {
          setErrors((e) => ({ ...e, dateCreated: undefined }));
        }
      }
    },
    [isDirty, performSave]
  );

  // Validate Step 1 per Section 3
  const validateStep1 = useCallback((): boolean => {
    const current = requestRef.current;
    const newErrors: Step1ValidationErrors = {};
    const issues: Array<{ message: string; fieldId?: string; step?: number }> = [];

    // Date created
    if (current.dateCreated && isDateInFuture(current.dateCreated)) {
      newErrors.dateCreated = "Date created cannot be in the future.";
      issues.push({
        message: "Date created cannot be in the future",
        fieldId: "field-dateCreated",
        step: 1,
      });
    }

    // Business justification
    const trimmed = (current.justification || "").trim();
    if (trimmed.length < 30) {
      const msg = `Write at least 30 characters. You have ${trimmed.length}.`;
      newErrors.justification = msg;
      issues.push({
        message: msg,
        fieldId: "field-justification",
        step: 1,
      });
    } else if (trimmed.length > 500) {
      newErrors.justification = "Justification must be 500 characters or fewer.";
      issues.push({
        message: "Justification must be 500 characters or fewer",
        fieldId: "field-justification",
        step: 1,
      });
    }

    setErrors(newErrors);
    setValidationIssues(issues);

    if (issues.length > 0) {
      // Scroll to and focus first issue
      const firstId = issues[0].fieldId;
      if (firstId) {
        setTimeout(() => {
          const el = document.getElementById(firstId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
            input?.focus();
          }
        }, 50);
      }
      return false;
    }

    return true;
  }, []);

  // Jump to step with optional line opening
  const handleJumpToStep = useCallback((step: number, lineIndex?: number) => {
    setCurrentStep(step);
    setVisitedSteps((v) => new Set([...v, step]));
    if (step === 2 && lineIndex !== undefined) {
      setInitialLineEditIndex(lineIndex);
    }
    setValidationIssues([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Continue Button Action (never disabled! Section 2 & 3)
  const handleContinue = () => {
    if (currentStep === 1) {
      const isValid = validateStep1();
      if (!isValid) return;

      // Advance to Step 2
      setCurrentStep(2);
      setVisitedSteps((v) => new Set([...v, 2]));
      setValidationIssues([]);

      // Immediate save on step change
      performSave(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (currentStep === 2) {
      // Advance to Step 3 (Review Step evaluates all readiness issues and disables submit until ready)
      setCurrentStep(3);
      setVisitedSteps((v) => new Set([...v, 3]));
      setValidationIssues([]);
      performSave(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (currentStep === 3) {
      // Step 3: Review and send
      const readiness = requestReadiness(request);
      if (!readiness.isReady) {
        setValidationIssues(
          readiness.issues.map((iss) => ({
            message: iss.message,
            fieldId: iss.fieldId,
            step: iss.step,
            lineIndex: iss.lineIndex,
          }))
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setConfirmModalOpen(true);
    }
  };

  // Back Button Action
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((s) => s - 1);
      setValidationIssues([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Step Change from Stepper
  const handleStepChange = (targetStep: number) => {
    if (targetStep === currentStep) return;

    if (targetStep > currentStep) {
      if (currentStep === 1) {
        const isValid = validateStep1();
        if (!isValid) return;
      }
    }

    setCurrentStep(targetStep);
    setVisitedSteps((v) => new Set([...v, targetStep]));
    setValidationIssues([]);
    performSave(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Manual Save Draft Button (never validates!)
  const handleSaveDraftButton = () => {
    performSave(true);
  };

  // Cancel Button Action
  const handleCancelClick = () => {
    if (isDirty) {
      setCancelModalOpen(true);
    } else {
      if (request.id && isDraftEmpty(request)) {
        localDraftRepository.discardIfEmpty(request.id, userId);
      }
      toast.success("Draft saved");
      router.push("/app/requests");
    }
  };

  // Cancel Modal: Keep as Draft
  const handleKeepAsDraft = async () => {
    setCancelModalOpen(false);
    await performSave(false);
    toast.success("Draft saved");
    router.push("/app/requests");
  };

  // Cancel Modal: Discard
  const handleDiscardChanges = async () => {
    setCancelModalOpen(false);
    if (request.id) {
      await localDraftRepository.discard(request.id, userId);
    }
    toast.success("Draft discarded");
    router.push("/app/requests");
  };

  // Discard draft from ⋯ header menu
  const handleHeaderDiscardDraft = useCallback(async () => {
    if (request.id) {
      await localDraftRepository.discard(request.id, userId);
    }
    toast.success("Draft discarded");
    router.push("/app/requests");
  }, [request.id, userId, router]);

  // Reload on conflict
  const handleReloadConflict = useCallback(async () => {
    if (!request.id) return;
    const latest = await localDraftRepository.get(request.id, userId);
    if (latest) {
      setRequest(latest);
      setHasConflict(false);
      setAutosaveStatus("saved");
      setIsDirty(false);
      toast.info("Draft reloaded with latest version.");
    }
  }, [request.id, userId]);

  // Resume draft from banner popover
  const handleResumeDraft = useCallback((draft: Request) => {
    setRequest(draft);
    setIsResuming(true);
    const resumeStep = (draft as any).savedStep || (draft.lines && draft.lines.length > 0 ? 2 : 1);
    setCurrentStep(resumeStep);
    setVisitedSteps(new Set(Array.from({ length: resumeStep }, (_, i) => i + 1)));
    setLastSavedTime(
      new Date(draft.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
    setAutosaveStatus("saved");
    setIsDirty(false);
    loadDraftsList();
  }, [loadDraftsList]);

  // Fix issue link clicked from banner
  const handleFixIssue = (issue: { message: string; fieldId?: string; step?: number; lineIndex?: number }) => {
    if (issue.step && issue.step !== currentStep) {
      handleJumpToStep(issue.step, issue.lineIndex);
    }
    if (issue.fieldId) {
      setTimeout(() => {
        const el = document.getElementById(issue.fieldId!);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
          input?.focus();
        }
      }, 100);
    }
  };

  const stepHasErrors = (stepNum: number) => {
    return validationIssues.some((iss) => iss.step === stepNum);
  };

  if (isLoadingDraft) {
    return (
      <div data-testid="draft-loading-screen" className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-card dark:bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-base font-semibold text-foreground">Loading draft…</p>
            <p className="text-sm text-muted-foreground">Restoring your requisition from local storage</p>
          </div>
          {/* Skeleton shimmer strips */}
          <div className="w-full max-w-md flex flex-col gap-3 mt-4">
            <div className="h-3 bg-muted/60 animate-pulse rounded-full w-3/4 mx-auto" />
            <div className="h-3 bg-muted/40 animate-pulse rounded-full w-1/2 mx-auto" />
            <div className="h-3 bg-muted/30 animate-pulse rounded-full w-2/3 mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  if (isDraftNotFound) {
    return (
      <div data-testid="draft-not-found-screen" className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">
          This draft no longer exists
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          This requisition draft has expired, was discarded, or removed by retention cleanup.
        </p>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => router.push("/app/requests")}
            className="text-sm cursor-pointer"
          >
            Back to Requisitions
          </Button>
          <Button
            onClick={() => router.push("/app/requests/new")}
            className="text-sm cursor-pointer"
          >
            Create New Draft
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <NewRequisitionShell
        currentStep={currentStep}
        visitedSteps={visitedSteps}
        onStepChange={handleStepChange}
        stepHasErrors={stepHasErrors}
        code={request.code || request.number}
        autosaveStatus={autosaveStatus}
        lastSavedTime={lastSavedTime}
        onRetryAutosave={() => performSave(false)}
        onDiscardDraft={handleHeaderDiscardDraft}
        hasConflict={hasConflict}
        onReloadConflict={handleReloadConflict}
        validationIssues={validationIssues}
        onFixIssue={handleFixIssue}
        onCancel={handleCancelClick}
        onSaveDraft={handleSaveDraftButton}
        onBack={handleBack}
        onContinue={handleContinue}
        continueLabel={currentStep === 3 ? "Send for approval" : "Continue"}
        continueDisabled={currentStep === 3 && !requestReadiness(request).isReady}
        continueDisabledReason={
          currentStep === 3 && !requestReadiness(request).isReady
            ? `Please fix all validation issues before sending for approval (${requestReadiness(request).issues.length} issues)`
            : undefined
        }
        isSavingDraft={isSavingDraft}
        otherDrafts={otherDrafts}
        onResumeDraft={handleResumeDraft}
        onOpenDraftManagement={() => setDraftManagementOpen(true)}
        linesCount={request.lines?.length || 0}
      >
        {currentStep === 1 && (
          <Step1Details
            request={request}
            onUpdate={handleUpdate}
            onBlurField={handleBlurField}
            errors={errors}
            otherDrafts={otherDrafts}
            onResumeDraft={handleResumeDraft}
            onOpenDraftManagement={() => setDraftManagementOpen(true)}
            onDraftsChange={loadDraftsList}
            isResuming={isResuming}
          />
        )}

        {currentStep === 2 && (
          <Step2LinesWorkspace
            lines={request.lines}
            onUpdateLines={(updatedLines) => {
              handleUpdate({ lines: updatedLines });
            }}
            durationMonths={12}
            budgetLines={budgetLines}
            sameFundingRoute={sameFundingRoute}
            onToggleSameFundingRoute={setSameFundingRoute}
            initialEditIndex={initialLineEditIndex}
            onClearInitialEditIndex={() => setInitialLineEditIndex(null)}
            onSaveLine={(savedLine, updatedLines) => {
              if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
              }
              const linesToSave = updatedLines || requestRef.current.lines;
              const nextRequest = {
                ...requestRef.current,
                lines: linesToSave,
              };
              requestRef.current = nextRequest;
              setRequest(nextRequest);
              performSave(false, nextRequest);
            }}
          />
        )}

        {currentStep === 3 && (
          <Step3ReviewAndSend
            request={request}
            onJumpToStep={handleJumpToStep}
            budgetLines={budgetLines}
            confirmModalOpen={confirmModalOpen}
            onOpenConfirmModalChange={setConfirmModalOpen}
          />
        )}
      </NewRequisitionShell>

      {/* Cancel Confirmation Modal: Keep as draft / Discard / Keep editing (§7) */}
      <AlertDialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Keep as draft?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes in this requisition. What would you like to do?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:justify-end">
            <Button data-confirm-cancel=""
              type="button"
              variant="outline"
              onClick={() => setCancelModalOpen(false)}
              className="min-h-[44px]"
            >
              Keep editing
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDiscardChanges}
              className="min-h-[44px]"
            >
              Discard
            </Button>
            <Button
              type="button"
              onClick={handleKeepAsDraft}
              className="min-h-[44px]"
            >
              Keep as draft
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Draft Management Module Modal */}
      <DraftManagementModal
        open={draftManagementOpen}
        onOpenChange={setDraftManagementOpen}
        userId={userId}
        currentDraftId={request.id}
        onResumeDraft={(draft) => {
          handleResumeDraft(draft);
          setDraftManagementOpen(false);
        }}
        onDraftsChange={loadDraftsList}
      />
    </>
  );
}

export function RequestBuilder(props: RequestBuilderProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-card dark:bg-background">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
            <div className="flex flex-col items-center gap-1">
              <p className="text-base font-semibold text-foreground">Loading builder…</p>
              <p className="text-sm text-muted-foreground">Setting up the requisition form</p>
            </div>
          </div>
        </div>
      }
    >
      <RequestBuilderInner {...props} />
    </Suspense>
  );
}
