"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  NewRequisitionShell,
  AutosaveStatus,
} from "./NewRequisitionShell";
import { Step1Details, Step1ValidationErrors } from "./Step1Details";
import { Step2LinesWorkspace } from "./Step2LinesWorkspace";
import { Step3ReviewAndSend } from "./Step3ReviewAndSend";
import { localDraftRepository, generateDraftNumber } from "@/lib/requisition/repository";
import {
  months,
  isDateBeforeToday,
  estimate,
  requestReadiness,
} from "@/lib/requisition/services";
import { getBudgetLines } from "@/lib/requisition/adapters";
import { REQUISITION_SETTINGS } from "@/lib/requisition/settings";
import type { Request, Line, BudgetLineOption } from "@/lib/requisition/types";
import { useRequisitionDevRole } from "@/components/oms/requests/foundation/requisition-dev-role.context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const AUTOSAVE_DEBOUNCE_MS = 1500;

export function canContinueBuilder(step: number, linesCount: number): boolean {
  if (step === 1) return true;
  return linesCount > 0;
}

export function hasMeaningfulChange(req: Partial<Request>): boolean {
  return (
    (req.title?.trim().length ?? 0) > 0 ||
    (req.engagementStart?.trim().length ?? 0) > 0 ||
    (req.engagementEnd?.trim().length ?? 0) > 0 ||
    (req.justification?.trim().length ?? 0) > 0 ||
    (req.lines?.length ?? 0) > 0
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

  // Step state
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(new Set([1]));

  // Request State
  const [request, setRequest] = useState<Request>(() => ({
    id: initialRequest?.id || "",
    number: initialRequest?.number || "",
    title: initialRequest?.title || "",
    engagementStart: initialRequest?.engagementStart || "",
    engagementEnd: initialRequest?.engagementEnd || "",
    justification: initialRequest?.justification || "",
    lines: initialRequest?.lines || [],
    version: initialRequest?.version || 1,
    updatedAt: initialRequest?.updatedAt || new Date().toISOString(),
    status: initialRequest?.status || "DRAFT",
    orgUnitName: "Dubai Integrated Economic Zones (DIEZ)",
    departmentName: persona?.department || "Digital Security",
    fiscalYear: `FY${new Date().getFullYear()}`,
    requestorId: persona?.id || "usr-omar",
    requestorName: persona?.name || "Omar Tariq",
  }));

  // Autosave & draft tracking
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedTime, setLastSavedTime] = useState<string>("");
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [isResuming, setIsResuming] = useState<boolean>(!!draftIdParam);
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
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // References
  const isSavingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  const requestRef = useRef(request);
  requestRef.current = request;

  const previousLinesCountRef = useRef(request.lines.length);
  const previousPeriodRef = useRef({
    start: request.engagementStart,
    end: request.engagementEnd,
  });

  // Load existing drafts for drafts banner
  const loadDraftsList = useCallback(async () => {
    try {
      const all = await localDraftRepository.list(persona?.id || "anonymous");
      setOtherDrafts(all.filter((d) => d.id !== requestRef.current.id));
    } catch {
      // Ignore in mock/SSR
    }
  }, [persona?.id]);

  useEffect(() => {
    loadDraftsList();
  }, [loadDraftsList]);

  // Load available budget lines
  useEffect(() => {
    let isMounted = true;
    getBudgetLines().then((lines) => {
      if (isMounted) setBudgetLines(lines);
    }).catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Resume draft from URL parameter ?draft={id}
  useEffect(() => {
    if (!draftIdParam) return;

    let isMounted = true;
    localDraftRepository
      .get(draftIdParam, persona?.id || "anonymous")
      .then((draft) => {
        if (draft && isMounted) {
          setRequest(draft);
          setIsResuming(true);
          setLastSavedTime(
            new Date(draft.updatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
          setAutosaveStatus("saved");
          setIsDirty(false);
        }
      })
      .catch(() => {
        // Fall back to new draft
      });

    return () => {
      isMounted = false;
    };
  }, [draftIdParam, persona?.id]);

  // Save implementation
  const performSave = useCallback(
    async (isManual = false): Promise<boolean> => {
      if (isSavingRef.current) return false;
      const current = requestRef.current;

      // Don't save empty drafts if user hasn't made meaningful changes
      if (!hasMeaningfulChange(current)) {
        return false;
      }

      isSavingRef.current = true;
      setIsSavingDraft(true);
      setAutosaveStatus("saving");

      try {
        let savedDraft: Request;
        const userId = persona?.id || "anonymous";

        if (!current.id) {
          // First meaningful change: create draft
          const created = await localDraftRepository.create(
            {
              ...current,
              number: generateDraftNumber(),
            },
            userId
          );
          savedDraft = created;
        } else {
          savedDraft = await localDraftRepository.save(current, userId);
        }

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
          // Schedule exponential backoff retry
          const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), 10000);
          retryCountRef.current += 1;
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            performSave(false);
          }, delay);
        }
        return false;
      } finally {
        isSavingRef.current = false;
        setIsSavingDraft(false);
      }
    },
    [persona?.id, loadDraftsList]
  );

  // Trigger autosave debounced (1500ms) on data changes
  const triggerDebouncedAutosave = useCallback(() => {
    setIsDirty(true);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      performSave(false);
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [performSave]);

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
      setRequest((prev) => {
        const next = { ...prev, ...patch };

        // Check if engagement period changed after lines exist
        if (
          (patch.engagementStart !== undefined || patch.engagementEnd !== undefined) &&
          next.lines.length > 0
        ) {
          const oldPeriod = previousPeriodRef.current;
          if (
            oldPeriod.start !== next.engagementStart ||
            oldPeriod.end !== next.engagementEnd
          ) {
            const newDur = months(next.engagementStart, next.engagementEnd);
            if (newDur.totalMonths > 0) {
              toast.info(`Estimates updated for ${next.lines.length} lines.`);
            }
            previousPeriodRef.current = {
              start: next.engagementStart,
              end: next.engagementEnd,
            };
          }
        }

        return next;
      });

      // Clear related field error on edit
      if (patch.title !== undefined) setErrors((e) => ({ ...e, title: undefined }));
      if (patch.engagementStart !== undefined)
        setErrors((e) => ({ ...e, engagementStart: undefined, engagementPeriod: undefined }));
      if (patch.engagementEnd !== undefined)
        setErrors((e) => ({ ...e, engagementEnd: undefined, engagementPeriod: undefined }));
      if (patch.justification !== undefined)
        setErrors((e) => ({ ...e, justification: undefined }));

      triggerDebouncedAutosave();
    },
    [triggerDebouncedAutosave]
  );

  // Field Blur Autosave & Inline Validation
  const handleBlurField = useCallback(
    (fieldName: string) => {
      // Trigger immediate save on blur
      if (isDirty) {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        performSave(false);
      }

      // Inline validation for blurred field
      const current = requestRef.current;
      if (fieldName === "title") {
        const trimmed = (current.title || "").trim();
        if (trimmed.length > 0 && trimmed.length < 3) {
          setErrors((e) => ({ ...e, title: "Title must be at least 3 characters." }));
        } else if (trimmed.length > 120) {
          setErrors((e) => ({ ...e, title: "Title cannot exceed 120 characters." }));
        }
      } else if (fieldName === "justification") {
        const trimmed = (current.justification || "").trim();
        if (trimmed.length > 0 && trimmed.length < 30) {
          setErrors((e) => ({
            ...e,
            justification: "Justification must be at least 30 characters.",
          }));
        } else if (trimmed.length > 500) {
          setErrors((e) => ({
            ...e,
            justification: "Justification cannot exceed 500 characters.",
          }));
        }
      }
    },
    [isDirty, performSave]
  );

  // Validate Step 1
  const validateStep1 = useCallback((): boolean => {
    const current = requestRef.current;
    const newErrors: Step1ValidationErrors = {};
    const issues: Array<{ message: string; fieldId?: string }> = [];

    // Title
    const trimmedTitle = (current.title || "").trim();
    if (trimmedTitle.length < 3) {
      newErrors.title = "Title must be at least 3 characters.";
      issues.push({ message: "Title must be at least 3 characters", fieldId: "field-title" });
    } else if (trimmedTitle.length > 120) {
      newErrors.title = "Title cannot exceed 120 characters.";
      issues.push({ message: "Title cannot exceed 120 characters", fieldId: "field-title" });
    }

    // Engagement Start
    if (!current.engagementStart) {
      newErrors.engagementStart = "Start date is required.";
      issues.push({ message: "Start date is required", fieldId: "field-engagementStart" });
    } else if (isDateBeforeToday(current.engagementStart)) {
      newErrors.engagementStart = "Start date cannot be before today.";
      issues.push({
        message: "Start date cannot be before today",
        fieldId: "field-engagementStart",
      });
    }

    // Engagement End
    if (!current.engagementEnd) {
      newErrors.engagementEnd = "End date is required.";
      issues.push({ message: "End date is required", fieldId: "field-engagementEnd" });
    } else if (current.engagementStart) {
      const dur = months(current.engagementStart, current.engagementEnd);
      if (dur.totalMonths === 0 && dur.remainingDays === 0) {
        newErrors.engagementEnd = `End date must be after ${current.engagementStart}.`;
        issues.push({
          message: `End date must be after ${current.engagementStart}`,
          fieldId: "field-engagementEnd",
        });
      } else if (dur.totalMonths > REQUISITION_SETTINGS.maxEngagementMonths) {
        newErrors.engagementPeriod = `Engagement period cannot exceed ${REQUISITION_SETTINGS.maxEngagementMonths} months.`;
        issues.push({
          message: `Engagement period cannot exceed ${REQUISITION_SETTINGS.maxEngagementMonths} months`,
          fieldId: "field-period",
        });
      }
    }

    // Justification
    const trimmedJustification = (current.justification || "").trim();
    if (trimmedJustification.length < 30) {
      newErrors.justification = "Justification must be at least 30 characters.";
      issues.push({
        message: "Justification must be at least 30 characters",
        fieldId: "field-justification",
      });
    } else if (trimmedJustification.length > 500) {
      newErrors.justification = "Justification cannot exceed 500 characters.";
      issues.push({
        message: "Justification cannot exceed 500 characters",
        fieldId: "field-justification",
      });
    }

    setErrors(newErrors);
    setValidationIssues(issues);

    if (issues.length > 0) {
      // Scroll to and focus the first issue
      const firstFieldId = issues[0].fieldId;
      if (firstFieldId) {
        setTimeout(() => {
          const el = document.getElementById(firstFieldId);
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

  // Continue Button Action (never disabled!)
  const handleContinue = () => {
    if (currentStep === 1) {
      const isValid = validateStep1();
      if (!isValid) return;

      // Advance to Step 2
      setCurrentStep(2);
      setVisitedSteps((v) => new Set([...v, 2]));
      setValidationIssues([]);

      // Trigger immediate save on step change
      performSave(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (currentStep === 2) {
      if (request.lines.length === 0) {
        setValidationIssues([
          { message: "At least one line is required before continuing to review", step: 2 },
        ]);
        return;
      }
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
      // Validate current step before advancing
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

  // Manual Save Draft Button
  const handleSaveDraftButton = () => {
    performSave(true);
  };

  // Cancel Button Action
  const handleCancelClick = () => {
    if (isDirty) {
      setCancelModalOpen(true);
    } else {
      toast.success("Draft saved");
      router.push("/app/requests");
    }
  };

  // Cancel Modal: Keep as Draft
  const handleKeepAsDraft = async () => {
    setCancelModalOpen(false);
    await performSave(true);
    router.push("/app/requests");
  };

  // Cancel Modal / Discard action: Discard Draft
  const handleDiscardDraft = async () => {
    setCancelModalOpen(false);
    if (request.id) {
      await localDraftRepository.discard(request.id, persona?.id || "anonymous");
    }
    toast.success("Draft discarded");
    router.push("/app/requests");
  };

  // Reload on Conflict
  const handleReloadConflict = async () => {
    if (!request.id) return;
    const latest = await localDraftRepository.get(request.id, persona?.id || "anonymous");
    if (latest) {
      setRequest(latest);
      setHasConflict(false);
      setAutosaveStatus("saved");
      toast.info("Draft reloaded with latest changes.");
    }
  };

  // Focus specific issue from "n things to fix" summary
  const handleFixIssue = (issue: {
    message: string;
    fieldId?: string;
    step?: number;
    lineIndex?: number;
  }) => {
    if (issue.step && issue.step !== currentStep) {
      handleJumpToStep(issue.step, issue.lineIndex);
      return;
    }
    if (issue.fieldId) {
      const el = document.getElementById(issue.fieldId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
        input?.focus();
      }
    }
  };

  // Resume draft from drafts banner
  const handleResumeDraft = (draft: Request) => {
    setRequest(draft);
    setIsResuming(true);
    setLastSavedTime(
      new Date(draft.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
    setAutosaveStatus("saved");
    setIsDirty(false);
    toast.success(`Resumed draft ${draft.number}`);
  };

  return (
    <>
      <NewRequisitionShell
        currentStep={currentStep}
        visitedSteps={visitedSteps}
        onStepChange={handleStepChange}
        stepHasErrors={(stepNum) => {
          if (stepNum === 1) return Object.keys(errors).length > 0;
          return false;
        }}
        draftNumber={request.number}
        autosaveStatus={autosaveStatus}
        lastSavedTime={lastSavedTime}
        onRetryAutosave={() => performSave(false)}
        onDiscardDraft={handleDiscardDraft}
        hasConflict={hasConflict}
        onReloadConflict={handleReloadConflict}
        validationIssues={validationIssues}
        onFixIssue={handleFixIssue}
        onCancel={handleCancelClick}
        onSaveDraft={handleSaveDraftButton}
        onBack={handleBack}
        onContinue={handleContinue}
        continueLabel={currentStep === 3 ? "Send for approval" : "Continue"}
        isSavingDraft={isSavingDraft}
      >
        {currentStep === 1 && (
          <Step1Details
            request={request}
            onUpdate={handleUpdate}
            onBlurField={handleBlurField}
            errors={errors}
            otherDrafts={otherDrafts}
            onResumeDraft={handleResumeDraft}
            isResuming={isResuming}
          />
        )}

        {currentStep === 2 && (
          <Step2LinesWorkspace
            lines={request.lines}
            onUpdateLines={(updatedLines) => {
              handleUpdate({ lines: updatedLines });
            }}
            durationMonths={months(request.engagementStart, request.engagementEnd).totalMonths || 12}
            budgetLines={budgetLines}
            sameFundingRoute={sameFundingRoute}
            onToggleSameFundingRoute={setSameFundingRoute}
            initialEditIndex={initialLineEditIndex}
            onClearInitialEditIndex={() => setInitialLineEditIndex(null)}
            onSaveLine={() => {
              performSave(false);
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

      {/* Cancel Confirmation Modal */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unsaved changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes in this requisition. What would you like to do?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-end">
            <Button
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
              onClick={handleDiscardDraft}
              className="min-h-[44px]"
            >
              Discard
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={handleKeepAsDraft}
              className="min-h-[44px]"
            >
              Keep as draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RequestBuilder(props: RequestBuilderProps) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading requisition builder…</div>}>
      <RequestBuilderInner {...props} />
    </Suspense>
  );
}
