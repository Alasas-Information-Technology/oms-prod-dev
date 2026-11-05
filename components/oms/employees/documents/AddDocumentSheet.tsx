"use client";

import {
  UploadChecklist,
  UploadDropZone,
  UploadFileCard,
  UploadProgressBar,
  formatFileSize
} from "@/components/oms/employees/upload";
import { AiBlobWarpAvatar } from "@/components/ui/ai-blob-warp";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/components/ui/utils";
import { commitEmployeeDocument, getDocumentPreviewUrl } from "@/lib/employee-documents/api";
import type {
  DocumentCommitPayload,
  DocumentType,
  EmployeeDocumentItem,
} from "@/lib/employee-documents/types";
import {
  applyAnalysis,
  canUseWhatWeRead,
  dateSourceFor,
  emptyReviewFill,
  markTouched,
  suggestTypeChange,
  useWhatWeRead,
  type ReviewFieldKey,
} from "@/lib/employee-documents/review-fill";
import { useUploadStateMachine } from "@/lib/employee-documents/upload-machine";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import React, { useEffect, useId, useState } from "react";
import { DocumentPreview } from "./shared/DocumentPreview";
import { ReadingTag } from "./shared/ReadingTag";

export interface AddDocumentSheetProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  employeeId?: string;
  preselectedTypeCode?: string | null;
  replacingDocument?: EmployeeDocumentItem | null;
  registryTypes: DocumentType[];
  onSaved: (doc: any) => void;
}

const STAGE_LABELS = ["Upload", "Security check", "Reading", "Review"] as const;
const ACCEPTED_FORMATS = [
  { label: "PDF" },
  { label: "JPG" },
  { label: "PNG" },
  { label: "WEBP" },
];
const FIELD_CLASS =
  "h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-60";

/**
 * Add / replace an employee document.
 *
 * The flow mirrors what happens to the file: upload → security check → reading
 * the dates → review. Every wait is visible, and the copy stays in plain
 * language ("We read the dates for you") rather than system terms.
 */
export const AddDocumentSheet: React.FC<AddDocumentSheetProps> = ({
  isOpen,
  onClose,
  mode,
  employeeId,
  preselectedTypeCode,
  replacingDocument,
  registryTypes,
  onSaved,
}) => {
  const machine = useUploadStateMachine();
  // A second, independent upload for the back of a two-sided document so the
  // front side's reading is never overwritten.
  const backSide = useUploadStateMachine();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const cameraInputRef = React.useRef<HTMLInputElement | null>(null);
  const backInputRef = React.useRef<HTMLInputElement | null>(null);
  const fieldId = useId();

  // Selected document type
  const [selectedType, setSelectedType] = useState<string>(
    preselectedTypeCode || replacingDocument?.typeCode || "PASSPORT"
  );

  // Form field values, reading tags and what the card gave us.
  // See lib/employee-documents/review-fill.ts for the rules.
  const [fill, setFill] = useState(emptyReviewFill);
  const [placeIssued, setPlaceIssued] = useState<string>("");

  // A reading that suggests a different document type than the one chosen.
  const [dismissedSuggestion, setDismissedSuggestion] = useState<string | null>(null);

  // Additional metadata & change details
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [showChangeDetails, setShowChangeDetails] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  // Local form validation error
  const [formError, setFormError] = useState<string | null>(null);
  const [activeRegionField, setActiveRegionField] = useState<string | null>(null);

  // Back side of a two-sided document (optional)
  const [backStagingId, setBackStagingId] = useState<string | null>(null);
  const [backFileMeta, setBackFileMeta] = useState<{ name: string; size: number } | null>(null);

  // Local copy of the file being reviewed, so the preview is the real document
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const clearLocalPreview = () => {
    setLocalPreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
  };

  // Get active type metadata from registry
  const typeDef: DocumentType =
    registryTypes.find((t) => t.typeCode === selectedType) ||
    registryTypes[0] ||
    ({
      typeCode: "PASSPORT",
      displayName: "Passport",
      sides: 1,
      numberRule: "REQUIRED",
      issueDateRule: "REQUIRED",
      expiryDateRule: "REQUIRED",
      maxSizeBytes: 10 * 1024 * 1024,
      requirementLevel: "MANDATORY",
    } as DocumentType);

  const maxSizeBytes = typeDef.maxSizeBytes || 10 * 1024 * 1024;

  // Reset or initialize state when the modal opens
  useEffect(() => {
    if (isOpen) {
      machine.reset();
      backSide.reset();
      const initialType =
        preselectedTypeCode || replacingDocument?.typeCode || "PASSPORT";
      setSelectedType(initialType);
      setFill(emptyReviewFill());
      setPlaceIssued("");
      setDismissedSuggestion(null);
      setBackStagingId(null);
      setBackFileMeta(null);
      clearLocalPreview();
      setFormError(null);
      setShowMoreDetails(false);
      setShowChangeDetails(false);
      setEffectiveDate("");
      setReason("");
    }
  }, [
    isOpen,
    preselectedTypeCode,
    replacingDocument,
    machine.reset,
    backSide.reset,
  ]);

  // When reading completes, fill every field the person has not typed in.
  // applyAnalysis never overwrites a typed field and never invents a value.
  useEffect(() => {
    if (machine.step !== "review" || !machine.analysis) return;

    // The type is never switched silently: a conflicting suggestion offers
    // "This looks like an Emirates ID. Switch?" instead of discarding it.
    setFill((current) => applyAnalysis(current, machine.analysis).state);
  }, [machine.step, machine.analysis]);

  const documentNumber = fill.values.documentNumber;
  const issueDate = fill.values.issueDate;
  const expiryDate = fill.values.expiryDate;
  const numTag = fill.tags.documentNumber;
  const issueTag = fill.tags.issueDate;
  const expiryTag = fill.tags.expiryDate;

  // The reading says this is a different type than the one chosen.
  const suggestedTypeCode = suggestTypeChange({
    suggestedCode: machine.analysis?.documentTypeSuggestion?.code,
    selectedCode: selectedType,
    dismissedCode: dismissedSuggestion,
    knownCodes: registryTypes.map((t) => t.typeCode),
  });
  const typeMismatch = suggestedTypeCode
    ? registryTypes.find((t) => t.typeCode === suggestedTypeCode) || null
    : null;

  const filledLate = fill.lastFillWasLate ? fill.lastFilled.length : 0;

  const isBusy = machine.isUploading || machine.isScanning || machine.isReading;
  const isReviewPhase = machine.isReview || machine.isSaving || machine.isSaved;
  // The form appears as soon as the file is stored. While the card is still
  // being read the person can start typing; the reading then fills only the
  // fields that are still empty and says so.
  const showReviewForm =
    isReviewPhase || (machine.isReading && Boolean(machine.stagingId));

  const machineStagingId = machine.stagingId;

  // Field change handlers: the value becomes the person's, so a later reading
  // will never overwrite it.
  const handleFieldChange = (key: ReviewFieldKey, val: string) => {
    setFill((current) => markTouched(current, key, val));
  };

  const handleNumberChange = (val: string) =>
    handleFieldChange("documentNumber", val);
  const handleIssueDateChange = (val: string) =>
    handleFieldChange("issueDate", val);
  const handleExpiryDateChange = (val: string) =>
    handleFieldChange("expiryDate", val);

  const handleUseWhatWeRead = (key: ReviewFieldKey) => {
    setFill((current) => useWhatWeRead(current, key));
  };

  const handleFileSelect = async (file: File) => {
    setFormError(null);
    clearLocalPreview();
    setLocalPreviewUrl(URL.createObjectURL(file));
    await machine.startUpload(file, {
      typeCode: selectedType,
      purpose: "DOCUMENT",
      autoAnalyze: true,
    });
  };

  const handleBackSideSelect = async (file: File) => {
    setFormError(null);
    setBackFileMeta({ name: file.name, size: file.size });
    const stagingId = await backSide.startUpload(file, {
      typeCode: selectedType,
      purpose: "DOCUMENT",
      autoAnalyze: false,
    });
    if (stagingId) {
      setBackStagingId(stagingId);
    } else {
      setBackFileMeta(null);
    }
  };

  const handleRemoveBackSide = () => {
    backSide.cancel();
    setBackStagingId(null);
    setBackFileMeta(null);
  };

  const handleChooseDifferentFile = () => {
    clearLocalPreview();
    machine.reset();
    setFill(emptyReviewFill());
    setDismissedSuggestion(null);
    setFormError(null);
  };

  const handleCancelUpload = () => {
    machine.cancel();
    setFormError(null);
  };

  const handleClose = () => {
    if (isBusy) machine.cancel();
    clearLocalPreview();
    onClose();
  };

  // Submission (attach to draft vs commit a new version)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (typeDef.numberRule === "REQUIRED" && !documentNumber.trim()) {
      setFormError("Please enter the document number.");
      return;
    }
    if (typeDef.issueDateRule === "REQUIRED" && !issueDate.trim()) {
      setFormError("Please choose the date this document was issued.");
      return;
    }
    if (typeDef.expiryDateRule === "REQUIRED" && !expiryDate.trim()) {
      setFormError("Please choose when this document expires.");
      return;
    }
    if (issueDate && expiryDate && expiryDate < issueDate) {
      setFormError("The expiry date cannot be earlier than the issue date.");
      return;
    }
    if (mode === "create" && expiryDate) {
      const today = new Date().toISOString().split("T")[0];
      if (expiryDate < today) {
        setFormError("This document has already expired. Please add a valid one.");
        return;
      }
    }

    if (!machineStagingId) {
      setFormError("Please add the document file first.");
      return;
    }

    const stagingIds = [machineStagingId];
    if (backStagingId) stagingIds.push(backStagingId);

    if (mode === "create") {
      const draftDoc = {
        id: `draft-${Date.now()}`,
        slotId: replacingDocument?.slotId,
        stagingId: machineStagingId,
        stagingIds,
        typeCode: selectedType,
        displayName: typeDef.displayName,
        category: typeDef.category,
        documentNumber,
        documentNumberMasked: documentNumber,
        issueDate: issueDate || null,
        expiryDate: expiryDate || null,
        placeIssued: placeIssued || null,
        fileName: machine.fileName || "document.pdf",
        fileSize: machine.fileSize || 0,
        dateSource: dateSourceFor(fill),
        isCurrent: true,
        createdAt: new Date().toISOString(),
      };

      onSaved(draftDoc);
      onClose();
      return;
    }

    if (!employeeId) return;

    const commitPayload: DocumentCommitPayload = {
      stagingIds,
      typeCode: selectedType,
      subject: { kind: "EMPLOYEE" },
      slotId: replacingDocument?.slotId,
      documentNumber,
      issueDate: issueDate || undefined,
      expiryDate: expiryDate || undefined,
      placeIssued: placeIssued || undefined,
      expectedVersion: replacingDocument?.versionNo,
      effectiveDate: effectiveDate || undefined,
      reason: reason || undefined,
    };

    const success = await machine.save(async () => {
      const savedDoc = await commitEmployeeDocument(employeeId, commitPayload);
      onSaved(savedDoc);
    });

    if (success) {
      onClose();
    }
  };

  // Which stage of the four we are showing
  const stage =
    isReviewPhase ? 4 : machine.isReading ? 3 : machine.isScanning ? 2 : 1;

  const stepHelp = machine.isUploading
    ? "Uploading your file"
    : machine.isScanning
      ? "Checking the file for safety"
      : machine.isReading
        ? "Reading the dates from your document"
        : null;

  const footerHint = machine.isSaving
    ? "Saving to the employee record…"
    : machine.isUploading || machine.isScanning || machine.isReading
      ? "Hang on, we are getting your file ready."
      : machine.isError
        ? "Something needs your attention above."
        : isReviewPhase
          ? "Check the details, then save."
          : "Choose a file to continue.";

  const previewUrl =
    localPreviewUrl ||
    (employeeId && replacingDocument?.fileId
      ? getDocumentPreviewUrl(employeeId, replacingDocument.fileId)
      : "");

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent className="flex max-h-[92vh] w-full flex-col gap-0 overflow-hidden rounded-2xl border-border/80 p-0 shadow-2xl outline-none focus:outline-none sm:max-w-[760px] sm:p-0">
        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelect(file);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileSelect(file);
            e.target.value = "";
          }}
        />
        <input
          ref={backInputRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleBackSideSelect(file);
            e.target.value = "";
          }}
        />

        {/* ── Header: what this is, and where we are ─────────────────────── */}
        <div className="shrink-0 border-b border-border/70 px-7 pb-4 pt-5">
          <div className="text-center">
            <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
              {replacingDocument
                ? `Replace ${replacingDocument.displayName}`
                : `Add ${typeDef.displayName}`}
            </DialogTitle>
            <DialogDescription className="mx-auto mt-1.5 max-w-[26rem] text-balance text-xs leading-relaxed text-muted-foreground">
              {isReviewPhase
                ? "Here is what we read. Change anything that looks wrong, then save."
                : "Add a photo or a scan. We check it and read the dates for you."}
            </DialogDescription>
          </div>

          <ol
            aria-label="Upload progress"
            className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-border/60 bg-muted/40 p-1"
          >
            {STAGE_LABELS.map((label, index) => {
              const stepNumber = index + 1;
              const isDone = stage > stepNumber;
              const isActive = stage === stepNumber;

              return (
                <li
                  key={label}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 transition-colors sm:flex-row sm:gap-1.5 sm:px-2",
                    isActive && "bg-card shadow-2xs ring-1 ring-border/70"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-[18px] shrink-0 items-center justify-center rounded-full text-[9px] font-bold transition-colors",
                      isDone || isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-border/80 text-muted-foreground"
                    )}
                  >
                    {isDone ? (
                      <Check className="size-2.5" aria-hidden="true" />
                    ) : (
                      stepNumber
                    )}
                  </span>
                  <span
                    className={cn(
                      "w-full text-center text-[10px] leading-[1.25] transition-colors sm:w-auto sm:whitespace-nowrap sm:text-left sm:text-[11px] sm:leading-4",
                      isActive
                        ? "font-semibold text-foreground"
                        : isDone
                          ? "font-medium text-foreground/80"
                          : "font-medium text-muted-foreground"
                    )}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <form
          id="add-document-form"
          onSubmit={handleSave}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-4">
            {/* ── Adding the file ───────────────────────────────────────── */}
            {!showReviewForm && (
              <div className="space-y-3">


                {/* Document type */}
                <div className="space-y-1.5">
                  <label
                    htmlFor={`${fieldId}-type`}
                    className="block text-xs font-semibold text-foreground"
                  >
                    What are you adding?
                  </label>


                  <div className="relative">
                    <select
                      id={`${fieldId}-type`}
                      disabled={Boolean(replacingDocument)}
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className={cn(FIELD_CLASS, "appearance-none pe-9")}
                    >
                      {registryTypes.map((type) => (
                        <option key={type.typeCode} value={type.typeCode}>
                          {type.displayName}
                          {type.requirementLevel === "MANDATORY" ? " (required)" : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {typeDef.requirementLevel === "MANDATORY"
                      ? "This document is required for the employee's record."
                      : "Saved to this employee's record."}
                  </p>
                </div>

                {/* <UploadFormatChips formats={ACCEPTED_FORMATS} /> */}

                {/* What we do with the file */}
                <div className="flex items-center gap-2.5 rounded-xl border border-secondary/70 bg-secondary/15 p-2">

                  {/* <Sparkles className="size-4" aria-hidden="true" /> */}
                  <AiBlobWarpAvatar aria-label="Default warp avatar" className="size-12" warpProps={{
                    colors: ["#4AB7B6", "#e5edbbff", "#7474C1"],

                  }} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-secondary">
                      We read the dates for you
                    </p>
                    <p className="text-[11px] leading-relaxed text-secondary-foreground/60 dark:text-white/40">
                      A clear, flat photo of the whole page gives the best result.
                    </p>
                  </div>

                </div>

                {/* Live state: processing, error, or the drop target */}
                {isBusy ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-2xs"
                  >
                    <UploadFileCard
                      fileName={machine.fileName || "Your file"}
                      meta={formatFileSize(machine.fileSize)}
                      state="processing"
                      progress={machine.isUploading ? machine.progress : 100}
                      progressLabel={stepHelp || "Getting your file ready"}
                      onCancel={handleCancelUpload}
                    />
                    <UploadChecklist
                      current={
                        machine.isScanning
                          ? "scan"
                          : machine.isReading
                            ? "read"
                            : "upload"
                      }
                    />
                  </div>
                ) : machine.isError && machine.error ? (
                  <div
                    role="alert"
                    className="space-y-3 rounded-2xl border border-rose-300/80 bg-rose-50/70 p-4 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-200"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400"
                      />
                      <div className="space-y-1">
                        <p className="text-[13px] font-semibold">
                          {machine.error.message}
                        </p>
                        <p className="text-[11px] leading-relaxed text-rose-800/90 dark:text-rose-200/80">
                          {machine.error.canRetry
                            ? "You can try again, or choose a different file."
                            : "Please choose a different file."}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 ps-6">
                      {machine.error.canRetry && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={machine.retry}
                        >
                          <RefreshCw className="size-3.5" aria-hidden="true" />
                          Try again
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Choose another file
                      </Button>
                    </div>
                  </div>
                ) : (
                  <UploadDropZone
                    title="Drag and drop your file here"
                    hint={`PDF, JPG, PNG or WebP · up to ${formatFileSize(maxSizeBytes)}`}
                    selectLabel="Choose file"
                    cameraLabel="Take a photo"
                    onSelect={() => fileInputRef.current?.click()}
                    onCamera={() => cameraInputRef.current?.click()}
                    onDropFile={handleFileSelect}
                  />
                )}

              </div>
            )}

            {/* ── Reviewing what we read ─────────────────────────────────── */}
            {showReviewForm && (
              <div className="space-y-3.5">
                {/* The accepted file */}
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-emerald-200/70 bg-card text-emerald-600 dark:border-emerald-900/60 dark:text-emerald-300">
                    <Check className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {machine.fileName || "Your file"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatFileSize(machine.fileSize)} · Checked and ready
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleChooseDifferentFile}
                    className="h-7 shrink-0 px-2 text-[11px] font-semibold text-primary hover:bg-primary-tint/60"
                  >
                    Choose different file
                  </Button>
                </div>

                {/* Still reading: the form is usable, the reading fills the gaps */}
                {machine.isReading && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-2.5 text-[12px] font-medium text-muted-foreground"
                  >
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    Reading the dates from your card. You can start typing.
                  </div>
                )}

                {/* Could not read the file */}
                {machine.analysis && !machine.analysis.readable && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50/70 p-3.5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200"
                  >
                    <AlertTriangle
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                    />
                    <div>
                      <p className="text-[13px] font-semibold">
                        We couldn&apos;t read this document
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed">
                        Please type the details from the preview. You can check
                        every field against the document.
                      </p>
                    </div>
                  </div>
                )}

                {/* The card looks like another type than the one chosen */}
                {typeMismatch && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300/80 bg-sky-50/70 p-3 text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/25 dark:text-sky-200"
                  >
                    <p className="text-[12px] font-medium">
                      This looks like an {typeMismatch.displayName}. Switch?
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setSelectedType(typeMismatch.typeCode);
                          setDismissedSuggestion(null);
                        }}
                      >
                        Switch to {typeMismatch.displayName}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setDismissedSuggestion(typeMismatch.typeCode)}
                      >
                        Keep {typeDef.displayName}
                      </Button>
                    </div>
                  </div>
                )}

                {/* A reading that landed after the person started */}
                {filledLate > 0 && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-200"
                  >
                    <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span className="text-[12px] font-medium">
                      We filled in {filledLate}{" "}
                      {filledLate === 1 ? "detail" : "details"} from the card.
                    </span>
                  </div>
                )}

                {(formError || machine.error) && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-300/80 bg-rose-50/70 p-3 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/25 dark:text-rose-200"
                  >
                    <AlertCircle
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400"
                    />
                    <span className="text-[12px] font-medium">
                      {formError || machine.error?.message}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-[236px_minmax(0,1fr)]">
                  {/* Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Preview
                      </span>
                      {machine.analysis?.regions &&
                        machine.analysis.regions.length > 0 && (
                          <span className="text-[11px] font-medium text-primary">
                            We highlighted what we read
                          </span>
                        )}
                    </div>
                    <DocumentPreview
                      url={previewUrl}
                      fileName={machine.fileName || "Document preview"}
                      regions={machine.analysis?.regions || []}
                      activeField={activeRegionField}
                      className="min-h-[300px]"
                    />
                  </div>

                  {/* Details */}
                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <label
                        htmlFor={`${fieldId}-type-review`}
                        className="block text-xs font-semibold text-foreground"
                      >
                        Document type
                      </label>
                      <div className="relative">
                        <select
                          id={`${fieldId}-type-review`}
                          disabled={Boolean(replacingDocument)}
                          value={selectedType}
                          onChange={(e) => setSelectedType(e.target.value)}
                          className={cn(FIELD_CLASS, "appearance-none pe-9")}
                        >
                          {registryTypes.map((type) => (
                            <option key={type.typeCode} value={type.typeCode}>
                              {type.displayName}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <label
                          htmlFor="doc-num-input"
                          className="text-xs font-semibold text-foreground"
                        >
                          Document number{" "}
                          {typeDef.numberRule === "REQUIRED" && "*"}
                        </label>                          <span className="flex items-center gap-2">
                            {canUseWhatWeRead(fill, "documentNumber") && (
                              <button
                                type="button"
                                onClick={() => handleUseWhatWeRead("documentNumber")}
                                className="text-[11px] font-semibold text-primary underline-offset-2 hover:underline"
                              >
                                Use what we read
                              </button>
                            )}
                            <ReadingTag state={numTag} fieldLabel="Document number" />
                          </span>
                        </div>
                      <input
                        id="doc-num-input"
                        type="text"
                        required={typeDef.numberRule === "REQUIRED"}
                        value={documentNumber}
                        onFocus={() => setActiveRegionField("documentNumber")}
                        onChange={(e) => handleNumberChange(e.target.value)}
                        placeholder="For example 784-1990-1234567-1"
                        className={cn(FIELD_CLASS, "font-medium")}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <label
                            htmlFor="doc-issue-input"
                            className="text-xs font-semibold text-foreground"
                          >
                            Valid from{" "}
                            {typeDef.issueDateRule === "REQUIRED" && "*"}
                          </label>
                          <span className="flex items-center gap-2">
                            {canUseWhatWeRead(fill, "issueDate") && (
                              <button
                                type="button"
                                onClick={() => handleUseWhatWeRead("issueDate")}
                                className="text-[11px] font-semibold text-primary underline-offset-2 hover:underline"
                              >
                                Use what we read
                              </button>
                            )}
                            <ReadingTag state={issueTag} fieldLabel="Valid from" />
                          </span>
                        </div>
                        <input
                          id="doc-issue-input"
                          type="date"
                          required={typeDef.issueDateRule === "REQUIRED"}
                          value={issueDate}
                          onFocus={() => setActiveRegionField("issueDate")}
                          onChange={(e) => handleIssueDateChange(e.target.value)}
                          className={FIELD_CLASS}
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <label
                            htmlFor="doc-expiry-input"
                            className="text-xs font-semibold text-foreground"
                          >
                            Expiry date{" "}
                            {typeDef.expiryDateRule === "REQUIRED" && "*"}
                          </label>
                          <span className="flex items-center gap-2">
                            {canUseWhatWeRead(fill, "expiryDate") && (
                              <button
                                type="button"
                                onClick={() => handleUseWhatWeRead("expiryDate")}
                                className="text-[11px] font-semibold text-primary underline-offset-2 hover:underline"
                              >
                                Use what we read
                              </button>
                            )}
                            <ReadingTag state={expiryTag} fieldLabel="Expiry date" />
                          </span>
                        </div>
                        <input
                          id="doc-expiry-input"
                          type="date"
                          required={typeDef.expiryDateRule === "REQUIRED"}
                          value={expiryDate}
                          onFocus={() => setActiveRegionField("expiryDate")}
                          onChange={(e) => handleExpiryDateChange(e.target.value)}
                          className={FIELD_CLASS}
                        />
                      </div>
                    </div>

                    {machine.analysis?.warnings && machine.analysis.warnings.length > 0 && (
                      <div className="space-y-1.5">
                        {machine.analysis.warnings.map((warning, index) => (
                          <div
                            key={index}
                            className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 p-2 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200"
                          >
                            <AlertTriangle
                              aria-hidden="true"
                              className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                            />
                            <span>{warning.message}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* More details */}
                    <div className="overflow-hidden rounded-xl border border-border/80">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setShowMoreDetails((prev) => !prev)}
                        aria-expanded={showMoreDetails}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-none px-3.5 py-2.5 text-xs font-semibold text-foreground hover:bg-muted/50"
                      >
                        <span>More details</span>
                        {showMoreDetails ? (
                          <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                        )}
                      </Button>
                      {showMoreDetails && (
                        <div className="space-y-1 border-t border-border/70 bg-muted/30 p-3.5">
                          <label
                            htmlFor={`${fieldId}-place`}
                            className="block text-[11px] font-semibold text-foreground"
                          >
                            Place of issue
                          </label>
                          <input
                            id={`${fieldId}-place`}
                            type="text"
                            value={placeIssued}
                            onChange={(e) => setPlaceIssued(e.target.value)}
                            placeholder="For example Dubai, UAE"
                            className={cn(FIELD_CLASS, "h-10 text-xs")}
                          />
                        </div>
                      )}
                    </div>

                    {/* Change details (edit mode) */}
                    {mode === "edit" && (
                      <div className="overflow-hidden rounded-xl border border-border/80">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setShowChangeDetails((prev) => !prev)}
                          aria-expanded={showChangeDetails}
                          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-none px-3.5 py-2.5 text-xs font-semibold text-foreground hover:bg-muted/50"
                        >
                          <span>When does this change apply?</span>
                          {showChangeDetails ? (
                            <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                          )}
                        </Button>
                        {showChangeDetails && (
                          <div className="space-y-3 border-t border-border/70 bg-muted/30 p-3.5">
                            <div className="space-y-1">
                              <label
                                htmlFor={`${fieldId}-effective`}
                                className="block text-[11px] font-semibold text-foreground"
                              >
                                Effective from
                              </label>
                              <input
                                id={`${fieldId}-effective`}
                                type="date"
                                value={effectiveDate}
                                onChange={(e) => setEffectiveDate(e.target.value)}
                                className={cn(FIELD_CLASS, "h-10 text-xs")}
                              />
                              <p className="text-[11px] text-muted-foreground">
                                Leave empty to apply the change today.
                              </p>
                            </div>
                            <div className="space-y-1">
                              <label
                                htmlFor={`${fieldId}-reason`}
                                className="block text-[11px] font-semibold text-foreground"
                              >
                                Why did it change?
                              </label>
                              <input
                                id={`${fieldId}-reason`}
                                type="text"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="For example renewed, or a corrected number"
                                className={cn(FIELD_CLASS, "h-10 text-xs")}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Back of a two-sided document */}
                {typeDef.sides === 2 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">
                      The other side{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </p>

                    {backStagingId && backFileMeta ? (
                      <UploadFileCard
                        fileName={backFileMeta.name}
                        meta={`${formatFileSize(backFileMeta.size)} · Back side added`}
                        state="ready"
                        onRemove={handleRemoveBackSide}
                      />
                    ) : backSide.isUploading || backSide.isScanning ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="rounded-xl border border-border bg-card p-3 shadow-2xs"
                      >
                        <UploadProgressBar
                          value={backSide.progress}
                          label="Adding the back side"
                        />
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => backInputRef.current?.click()}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-dashed border-primary/30 bg-primary-tint/30 px-4 py-3 text-xs font-semibold text-primary hover:bg-primary-tint/60"
                      >
                        <Sparkles className="size-4" aria-hidden="true" />
                        Add the back of the document
                      </Button>
                    )}

                    {backSide.error && (
                      <p role="alert" className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        {backSide.error.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Footer actions ─────────────────────────────────────────── */}
          <div className="mt-auto flex shrink-0 flex-col gap-3 border-t border-border/70 bg-card px-7 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[26rem] text-[11px] leading-relaxed text-muted-foreground">
              {footerHint}
            </p>
            <div className="flex shrink-0 items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={machine.isSaving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!isReviewPhase || machine.isSaving}
                className="min-w-[8.5rem]"
              >
                {machine.isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : isReviewPhase ? (
                  "Save document"
                ) : machine.isUploading || machine.isScanning || machine.isReading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Working…
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
