"use client";

import React, { useState, useEffect, useId } from "react";
import {
  X,
  Upload,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Calendar,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { FileDropZone } from "./shared/FileDropZone";
import { DocumentPreview } from "./shared/DocumentPreview";
import { ReadingTag } from "./shared/ReadingTag";
import { useUploadStateMachine } from "@/lib/employee-documents/upload-machine";
import type {
  DocumentType,
  EmployeeDocumentItem,
  DocumentCommitPayload,
  ExtractedField,
  ReadingTagState,
} from "@/lib/employee-documents/types";
import { commitEmployeeDocument, getDocumentDownloadUrl } from "@/lib/employee-documents/api";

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

/**
 * Add / Replace Document Sheet
 * Conforming to Spec Sections 8.2 and 8.5.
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

  // Selected document type
  const [selectedType, setSelectedType] = useState<string>(
    preselectedTypeCode || replacingDocument?.typeCode || "PASSPORT"
  );

  // Form field values
  const [documentNumber, setDocumentNumber] = useState<string>("");
  const [issueDate, setIssueDate] = useState<string>("");
  const [expiryDate, setExpiryDate] = useState<string>("");
  const [placeIssued, setPlaceIssued] = useState<string>("");

  // Reading tags for each field
  const [numTag, setNumTag] = useState<ReadingTagState>("none");
  const [issueTag, setIssueTag] = useState<ReadingTagState>("none");
  const [expiryTag, setExpiryTag] = useState<ReadingTagState>("none");

  // Track original extracted values to detect user changes
  const [extractedValues, setExtractedValues] = useState<{
    num?: string;
    issue?: string;
    expiry?: string;
  }>({});

  // Additional metadata & Change details collapsible
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [showChangeDetails, setShowChangeDetails] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  // Local form validation error
  const [formError, setFormError] = useState<string | null>(null);
  const [activeRegionField, setActiveRegionField] = useState<string | null>(null);

  // Active side for two-sided uploads (front / back)
  const [frontStagingId, setFrontStagingId] = useState<string | null>(null);
  const [backStagingId, setBackStagingId] = useState<string | null>(null);
  const [frontFileMeta, setFrontFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [backFileMeta, setBackFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [activeSide, setActiveSide] = useState<"front" | "back">("front");

  // Get active type metadata from registry
  const typeDef =
    registryTypes.find((t) => t.typeCode === selectedType) ||
    registryTypes[0] || {
      typeCode: "PASSPORT",
      displayName: "Passport",
      sides: 1,
      numberRule: "REQUIRED",
      issueDateRule: "REQUIRED",
      expiryDateRule: "REQUIRED",
    };

  // Reset or initialize state when sheet opens
  useEffect(() => {
    if (isOpen) {
      machine.reset();
      const initialType =
        preselectedTypeCode || replacingDocument?.typeCode || "PASSPORT";
      setSelectedType(initialType);
      setDocumentNumber("");
      setIssueDate("");
      setExpiryDate("");
      setPlaceIssued("");
      setNumTag("none");
      setIssueTag("none");
      setExpiryTag("none");
      setExtractedValues({});
      setFrontStagingId(null);
      setBackStagingId(null);
      setFrontFileMeta(null);
      setBackFileMeta(null);
      setActiveSide("front");
      setFormError(null);
      setShowMoreDetails(false);
      setShowChangeDetails(false);
      setEffectiveDate("");
      setReason("");
    }
  }, [isOpen, preselectedTypeCode, replacingDocument]);

  // When analysis completes in state machine, populate extracted fields
  useEffect(() => {
    if (machine.step === "review" && machine.analysis) {
      const { fields } = machine.analysis;

      if (fields.documentNumber) {
        setDocumentNumber(fields.documentNumber.value);
        setNumTag(fields.documentNumber.verified ? "verified" : "read");
      }
      if (fields.issueDate) {
        setIssueDate(fields.issueDate.value);
        setIssueTag(fields.issueDate.verified ? "verified" : "read");
      }
      if (fields.expiryDate) {
        setExpiryDate(fields.expiryDate.value);
        setExpiryTag(fields.expiryDate.verified ? "verified" : "read");
      }

      setExtractedValues({
        num: fields.documentNumber?.value,
        issue: fields.issueDate?.value,
        expiry: fields.expiryDate?.value,
      });

      // If document type suggestion has high confidence, pre-select it
      if (machine.analysis.documentTypeSuggestion?.code) {
        const suggested = machine.analysis.documentTypeSuggestion.code;
        const exists = registryTypes.some((t) => t.typeCode === suggested);
        if (exists && !preselectedTypeCode && !replacingDocument) {
          setSelectedType(suggested);
        }
      }
    }
  }, [machine.step, machine.analysis, registryTypes, preselectedTypeCode, replacingDocument]);

  // Field change handlers that update tag to "changed" when modified by user
  const handleNumberChange = (val: string) => {
    setDocumentNumber(val);
    if (extractedValues.num !== undefined) {
      setNumTag(val === extractedValues.num ? (machine.analysis?.fields.documentNumber?.verified ? "verified" : "read") : "changed");
    }
  };

  const handleIssueDateChange = (val: string) => {
    setIssueDate(val);
    if (extractedValues.issue !== undefined) {
      setIssueTag(val === extractedValues.issue ? (machine.analysis?.fields.issueDate?.verified ? "verified" : "read") : "changed");
    }
  };

  const handleExpiryDateChange = (val: string) => {
    setExpiryDate(val);
    if (extractedValues.expiry !== undefined) {
      setExpiryTag(val === extractedValues.expiry ? (machine.analysis?.fields.expiryDate?.verified ? "verified" : "read") : "changed");
    }
  };

  // Upload handler for FileDropZone
  const handleFileSelect = async (file: File, side: "front" | "back" = "front") => {
    setFormError(null);
    if (side === "front") {
      setFrontFileMeta({ name: file.name, size: file.size });
    } else {
      setBackFileMeta({ name: file.name, size: file.size });
    }

    await machine.startUpload(file, {
      typeCode: selectedType,
      purpose: "DOCUMENT",
      autoAnalyze: true,
    });

    if (side === "front") {
      setFrontStagingId(machine.stagingId);
    } else {
      setBackStagingId(machine.stagingId);
    }
  };

  // Submission handler (Create draft vs Edit commit)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate required fields
    if (typeDef.numberRule === "REQUIRED" && !documentNumber.trim()) {
      setFormError("Document number is required.");
      return;
    }
    if (typeDef.issueDateRule === "REQUIRED" && !issueDate.trim()) {
      setFormError("Valid from date is required.");
      return;
    }
    if (typeDef.expiryDateRule === "REQUIRED" && !expiryDate.trim()) {
      setFormError("Expiry date is required.");
      return;
    }

    // Expiry date must not be before issue date
    if (issueDate && expiryDate && expiryDate < issueDate) {
      setFormError("Expiry date cannot be earlier than valid from date.");
      return;
    }

    // On create mode: cannot save with an expired document (Spec Section 5)
    if (mode === "create" && expiryDate) {
      const today = new Date().toISOString().split("T")[0];
      if (expiryDate < today) {
        setFormError("This document is expired and cannot be used for a new employee.");
        return;
      }
    }

    const effectiveStagingId = machine.stagingId || frontStagingId;
    if (!effectiveStagingId) {
      setFormError("Please upload the document file first.");
      return;
    }

    const stagingIds = [effectiveStagingId];
    if (backStagingId) {
      stagingIds.push(backStagingId);
    }

    if (mode === "create") {
      // Create mode: attach to draft
      const draftDoc = {
        id: `draft-${Date.now()}`,
        slotId: replacingDocument?.slotId,
        stagingId: effectiveStagingId,
        stagingIds,
        typeCode: selectedType,
        displayName: typeDef.displayName,
        category: typeDef.category,
        documentNumber,
        documentNumberMasked: documentNumber,
        issueDate: issueDate || null,
        expiryDate: expiryDate || null,
        placeIssued: placeIssued || null,
        fileName: machine.fileName || frontFileMeta?.name || "document.pdf",
        fileSize: machine.fileSize || frontFileMeta?.size || 0,
        dateSource: numTag === "changed" || issueTag === "changed" || expiryTag === "changed" ? "EXTRACTED_EDITED" : numTag === "verified" || issueTag === "verified" || expiryTag === "verified" ? "EXTRACTED" : "MANUAL",
        isCurrent: true,
        createdAt: new Date().toISOString(),
      };

      onSaved(draftDoc);
      onClose();
    } else {
      // Edit mode: Commit via API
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
    }
  };

  // Stage calculation for indicator
  const stage =
    machine.step === "idle" || machine.step === "uploading"
      ? 1
      : machine.step === "scanning"
      ? 2
      : machine.step === "reading"
      ? 3
      : 4; // review or saving/saved

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-4xl p-0 flex flex-col h-full bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800"
      >
        {/* Sheet Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <SheetTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {replacingDocument ? `Replace ${replacingDocument.displayName}` : "Add Document"}
              </SheetTitle>
              <SheetDescription className="text-xs text-slate-500 mt-0.5">
                {mode === "create"
                  ? "Saved with the employee when you create it."
                  : "Commits a new verified version to the employee's permanent record."}
              </SheetDescription>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sheet"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stage Indicator (Spec 8.2: Upload -> Security check -> Reading -> Review) */}
          <nav aria-label="Upload progress" className="pt-2">
            <ol className="grid grid-cols-4 gap-2 text-xs">
              <li
                className={`flex items-center gap-2 pb-2 border-b-2 font-semibold ${
                  stage >= 1
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                    : "border-slate-200 text-slate-400 dark:border-slate-800"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="truncate">Upload</span>
              </li>
              <li
                className={`flex items-center gap-2 pb-2 border-b-2 font-semibold ${
                  stage >= 2
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                    : "border-slate-200 text-slate-400 dark:border-slate-800"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="truncate">Security check</span>
              </li>
              <li
                className={`flex items-center gap-2 pb-2 border-b-2 font-semibold ${
                  stage >= 3
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                    : "border-slate-200 text-slate-400 dark:border-slate-800"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="truncate">Reading</span>
              </li>
              <li
                className={`flex items-center gap-2 pb-2 border-b-2 font-semibold ${
                  stage >= 4
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                    : "border-slate-200 text-slate-400 dark:border-slate-800"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-[11px] flex items-center justify-center shrink-0">
                  4
                </span>
                <span className="truncate">Review</span>
              </li>
            </ol>
          </nav>
        </div>

        {/* Sheet Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* UPLOAD / READING PHASE */}
          {machine.step !== "review" && machine.step !== "saving" && machine.step !== "saved" && (
            <div className="max-w-xl mx-auto space-y-5">
              {/* Document Type Picker (if not locked by replace) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Document Type
                </label>
                <select
                  disabled={Boolean(replacingDocument)}
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[44px]"
                >
                  {registryTypes.map((type) => (
                    <option key={type.typeCode} value={type.typeCode}>
                      {type.displayName} {type.requirementLevel === "MANDATORY" ? "(Required)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* File Drop Area */}
              <FileDropZone
                sides={typeDef.sides || 1}
                activeSide={activeSide}
                onSideChange={setActiveSide}
                frontFile={frontFileMeta}
                backFile={backFileMeta}
                isUploading={machine.isUploading || machine.isScanning || machine.isReading}
                uploadProgress={machine.progress}
                errorMessage={machine.error?.message}
                canRetry={machine.error?.canRetry}
                onFileSelect={handleFileSelect}
                onCancel={machine.cancel}
                onRetry={machine.retry}
              />
            </div>
          )}

          {/* REVIEW PHASE (Left: Preview with Regions, Right: Form) */}
          {(machine.step === "review" || machine.step === "saving" || machine.step === "saved") && (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Unreadable document warning alert if extraction could not read fields */}
              {machine.analysis && !machine.analysis.readable && (
                <div
                  role="alert"
                  className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs"
                >
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">
                      We couldn't read this document
                    </p>
                    <p className="mt-0.5">
                      Please enter the details manually from the document preview.
                    </p>
                  </div>
                </div>
              )}

              {/* Form level error */}
              {(formError || machine.error) && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 text-xs flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError || machine.error?.message}</span>
                </div>
              )}

              {/* Two-column layout: Left preview, Right form */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Left: Document Preview */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Document Preview
                    </span>
                    {machine.analysis?.regions && machine.analysis.regions.length > 0 && (
                      <span className="text-[11px] text-indigo-600 font-medium">
                        Highlighting detected fields
                      </span>
                    )}
                  </div>
                  {/* File preview object / iframe */}
                  <DocumentPreview
                    url={
                      employeeId && replacingDocument?.fileId
                        ? getDocumentDownloadUrl(employeeId, replacingDocument.fileId)
                        : URL.createObjectURL(new Blob([""], { type: "application/pdf" }))
                    }
                    fileName={machine.fileName || "document.pdf"}
                    regions={machine.analysis?.regions || []}
                    activeField={activeRegionField}
                    className="min-h-[460px]"
                  />
                </div>

                {/* Right: Review Form */}
                <div className="space-y-4">
                  {/* Document Type Field */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Document Type
                    </label>
                    <select
                      disabled={Boolean(replacingDocument)}
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
                    >
                      {registryTypes.map((type) => (
                        <option key={type.typeCode} value={type.typeCode}>
                          {type.displayName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Document Number Field */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Document Number {typeDef.numberRule === "REQUIRED" && "*"}
                      </label>
                      <ReadingTag state={numTag} fieldLabel="Document number" />
                    </div>
                    <input
                      type="text"
                      required={typeDef.numberRule === "REQUIRED"}
                      value={documentNumber}
                      onFocus={() => setActiveRegionField("documentNumber")}
                      onChange={(e) => handleNumberChange(e.target.value)}
                      placeholder="e.g. 784-1990-1234567-1 or N12345678"
                      className="w-full px-3 py-2 text-xs font-mono font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[44px]"
                    />
                  </div>

                  {/* Valid From & Expiry Date Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Valid From */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Valid From {typeDef.issueDateRule === "REQUIRED" && "*"}
                        </label>
                        <ReadingTag state={issueTag} fieldLabel="Valid from" />
                      </div>
                      <input
                        type="date"
                        required={typeDef.issueDateRule === "REQUIRED"}
                        value={issueDate}
                        onFocus={() => setActiveRegionField("issueDate")}
                        onChange={(e) => handleIssueDateChange(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[44px]"
                      />
                    </div>

                    {/* Expiry Date */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Expiry Date {typeDef.expiryDateRule === "REQUIRED" && "*"}
                        </label>
                        <ReadingTag state={expiryTag} fieldLabel="Expiry date" />
                      </div>
                      <input
                        type="date"
                        required={typeDef.expiryDateRule === "REQUIRED"}
                        value={expiryDate}
                        onFocus={() => setActiveRegionField("expiryDate")}
                        onChange={(e) => handleExpiryDateChange(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[44px]"
                      />
                    </div>
                  </div>

                  {/* Field Specific Warnings (from analysis) */}
                  {machine.analysis?.warnings && machine.analysis.warnings.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {machine.analysis.warnings.map((w, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-md"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>{w.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Collapsible: More Details (Place issued) */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden pt-1">
                    <button
                      type="button"
                      onClick={() => setShowMoreDetails((prev) => !prev)}
                      className="w-full px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <span>More details</span>
                      {showMoreDetails ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {showMoreDetails && (
                      <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-900/40">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                            Place of Issue
                          </label>
                          <input
                            type="text"
                            value={placeIssued}
                            onChange={(e) => setPlaceIssued(e.target.value)}
                            placeholder="e.g. Dubai, UAE"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Collapsible: Change details (Edit mode only - effective from, reason per HV) */}
                  {mode === "edit" && (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden pt-1">
                      <button
                        type="button"
                        onClick={() => setShowChangeDetails((prev) => !prev)}
                        className="w-full px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <span>Change details (effective date & reason)</span>
                        {showChangeDetails ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                      {showChangeDetails && (
                        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-900/40">
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                              Effective Date
                            </label>
                            <input
                              type="date"
                              value={effectiveDate}
                              onChange={(e) => setEffectiveDate(e.target.value)}
                              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                              Reason for Change
                            </label>
                            <input
                              type="text"
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                              placeholder="e.g. Document renewed / corrected"
                              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions Footer */}
                  <div className="pt-4 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => machine.reset()}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    >
                      Choose different file
                    </button>
                    <button
                      type="submit"
                      disabled={machine.isSaving}
                      className="min-h-[44px] px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-all flex items-center gap-2"
                    >
                      {machine.isSaving ? (
                        <span>Saving...</span>
                      ) : (
                        <span>Save document</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

