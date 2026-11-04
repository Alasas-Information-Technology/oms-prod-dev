"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Lock,
  Sparkles,
  Shield,
  Calendar,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Layers,
  Info,
  Loader2,
} from "lucide-react";
import type {
  DocumentType,
  DocumentCategory,
  DocumentRule,
  AppliesTo,
  RequirementLevel,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
} from "@/lib/employee-documents/types";

interface DocumentTypeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  documentType: DocumentType | null; // null = Add, non-null = Edit
  onSave: (
    input: CreateDocumentTypeInput | UpdateDocumentTypeInput,
    id?: string
  ) => Promise<void>;
  isSaving: boolean;
}

const CATEGORY_OPTIONS: { value: DocumentCategory; label: string }[] = [
  { value: "IDENTITY", label: "Identity & Passports" },
  { value: "IMMIGRATION", label: "Immigration & Visas" },
  { value: "EMPLOYMENT", label: "Employment & Contracts" },
  { value: "EDUCATION", label: "Education & Qualifications" },
  { value: "HEALTH", label: "Health & Medical" },
  { value: "HOUSING", label: "Housing & Tenancy" },
  { value: "OTHER", label: "Other Documents" },
];

const EXTRACTOR_OPTIONS = [
  {
    value: "",
    label: "None (Manual entry)",
    description: "Users enter document dates and numbers manually.",
  },
  {
    value: "MRZ_TD3",
    label: "Passport MRZ (TD3)",
    description: "Reads 2-line machine-readable zone with check digit verification.",
  },
  {
    value: "UAE_EID",
    label: "UAE Emirates ID",
    description: "Reads front dates and back 3-line TD1 machine-readable zone.",
  },
  {
    value: "GENERIC_DATES",
    label: "Generic Dates Reader",
    description: "Detects issue and expiry dates beside recognized labels.",
  },
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function codeify(text: string): string {
  return text
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function DocumentTypeSheet({
  isOpen,
  onClose,
  documentType,
  onSave,
  isSaving,
}: DocumentTypeSheetProps) {
  const isEditing = Boolean(documentType);

  // Form State
  const [displayName, setDisplayName] = useState("");
  const [typeCode, setTypeCode] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("OTHER");
  const [folderSlug, setFolderSlug] = useState("");
  const [appliesTo, setAppliesTo] = useState<AppliesTo>("EMPLOYEE");
  const [requirementLevel, setRequirementLevel] = useState<RequirementLevel>("OPTIONAL");
  const [requirementCode, setRequirementCode] = useState<string>("");
  const [issueDateRule, setIssueDateRule] = useState<DocumentRule>("OPTIONAL");
  const [expiryDateRule, setExpiryDateRule] = useState<DocumentRule>("REQUIRED");
  const [numberRule, setNumberRule] = useState<DocumentRule>("REQUIRED");
  const [allowsMultiple, setAllowsMultiple] = useState(false);
  const [sides, setSides] = useState<1 | 2>(1);
  const [extractorCode, setExtractorCode] = useState<string>("");
  const [warnDays, setWarnDays] = useState(30);
  const [sensitive, setSensitive] = useState(false);
  const [encryptNumber, setEncryptNumber] = useState(false);
  const [maxSizeMb, setMaxSizeMb] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  // User touched state for auto-generation
  const [manuallyChangedCode, setManuallyChangedCode] = useState(false);
  const [manuallyChangedSlug, setManuallyChangedSlug] = useState(false);

  // Populate on open / change
  useEffect(() => {
    if (documentType) {
      setDisplayName(documentType.displayName || "");
      setTypeCode(documentType.typeCode || "");
      setCategory(documentType.category || "OTHER");
      setFolderSlug(documentType.folderSlug || "");
      setAppliesTo(documentType.appliesTo || "EMPLOYEE");
      setRequirementLevel(documentType.requirementLevel || "OPTIONAL");
      setRequirementCode(documentType.requirementCode || "");
      setIssueDateRule(documentType.issueDateRule || "OPTIONAL");
      setExpiryDateRule(documentType.expiryDateRule || "REQUIRED");
      setNumberRule(documentType.numberRule || "REQUIRED");
      setAllowsMultiple(Boolean(documentType.allowsMultiple));
      setSides(documentType.sides === 2 ? 2 : 1);
      setExtractorCode(documentType.extractorCode || "");
      setWarnDays(documentType.warnDays ?? 30);
      setSensitive(Boolean(documentType.sensitive));
      setEncryptNumber(Boolean(documentType.encryptNumber));
      setMaxSizeMb(
        documentType.maxSizeBytes
          ? Math.round(documentType.maxSizeBytes / (1024 * 1024))
          : 10
      );
      setIsActive(documentType.isActive !== false);
      setManuallyChangedCode(true);
      setManuallyChangedSlug(true);
    } else {
      // Defaults for new type
      setDisplayName("");
      setTypeCode("");
      setCategory("OTHER");
      setFolderSlug("");
      setAppliesTo("EMPLOYEE");
      setRequirementLevel("OPTIONAL");
      setRequirementCode("");
      setIssueDateRule("OPTIONAL");
      setExpiryDateRule("REQUIRED");
      setNumberRule("REQUIRED");
      setAllowsMultiple(false);
      setSides(1);
      setExtractorCode("GENERIC_DATES");
      setWarnDays(30);
      setSensitive(false);
      setEncryptNumber(false);
      setMaxSizeMb(10);
      setIsActive(true);
      setManuallyChangedCode(false);
      setManuallyChangedSlug(false);
    }
    setValidationError(null);
  }, [documentType, isOpen]);

  // Handle Display Name change with auto-generation of code and slug
  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value);
    if (!isEditing) {
      if (!manuallyChangedCode) {
        setTypeCode(codeify(value));
      }
      if (!manuallyChangedSlug) {
        setFolderSlug(slugify(value));
      }
    }
  };

  // Live "What this changes" summary points
  const liveSummaryItems = useMemo(() => {
    const items: { icon: string; text: string; highlight?: boolean }[] = [];

    if (requirementLevel === "MANDATORY") {
      items.push({
        icon: "📋",
        text: "New employees must have this document before their profile can be created",
        highlight: true,
      });
      if (requirementCode === "IDENTITY_CARD") {
        items.push({
          icon: "🪪",
          text: "Satisfies the mandatory Identity Card requirement (Emirates ID or National ID)",
        });
      } else if (requirementCode === "PASSPORT") {
        items.push({
          icon: "🛂",
          text: "Satisfies the mandatory Passport requirement",
        });
      }
    } else {
      items.push({
        icon: "📄",
        text: "Optional document that can be uploaded during onboarding or at any later time",
      });
    }

    if (expiryDateRule === "REQUIRED") {
      items.push({
        icon: "📅",
        text: "Expiry date is required when uploading this document",
        highlight: true,
      });
    } else if (expiryDateRule === "OPTIONAL") {
      items.push({
        icon: "📅",
        text: "Expiry date is optional",
      });
    } else {
      items.push({
        icon: "📅",
        text: "Expiry date is not tracked for this document",
      });
    }

    if (issueDateRule === "REQUIRED") {
      items.push({
        icon: "🗓️",
        text: "Valid from (issue) date is required when uploading this document",
      });
    }

    if (numberRule === "REQUIRED") {
      items.push({
        icon: "🔢",
        text: encryptNumber
          ? "Document number is required, encrypted with AES-256 at rest, and masked on screen"
          : "Document number is required",
      });
    }

    if (sensitive) {
      items.push({
        icon: "🔒",
        text: "Only HR personnel with sensitive document permission can view these files",
        highlight: true,
      });
    }

    if (sides === 2) {
      items.push({
        icon: "📑",
        text: "Both front and back scans are required during upload",
      });
    }

    if (extractorCode) {
      const ext = EXTRACTOR_OPTIONS.find((e) => e.value === extractorCode);
      items.push({
        icon: "🤖",
        text: `Automated scanner will pre-fill dates using ${ext?.label || extractorCode}`,
      });
    } else {
      items.push({
        icon: "✍️",
        text: "Dates and details will be entered manually without automated reading",
      });
    }

    if (expiryDateRule !== "NONE" && warnDays > 0) {
      items.push({
        icon: "⚠️",
        text: `System will flag the document as expiring ${warnDays} days before its expiry date`,
      });
    }

    if (allowsMultiple) {
      items.push({
        icon: "📚",
        text: "Employees may hold multiple active copies of this document concurrently",
      });
    }

    if (appliesTo === "FAMILY") {
      items.push({
        icon: "👨‍👩‍👧",
        text: "This document applies to family members only",
      });
    } else if (appliesTo === "BOTH") {
      items.push({
        icon: "👥",
        text: "Applies to both employees and family members",
      });
    }

    return items;
  }, [
    requirementLevel,
    requirementCode,
    expiryDateRule,
    issueDateRule,
    numberRule,
    encryptNumber,
    sensitive,
    sides,
    extractorCode,
    warnDays,
    allowsMultiple,
    appliesTo,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setValidationError("Please enter a document name.");
      return;
    }

    const trimmedCode = typeCode.trim().toUpperCase();
    if (!trimmedCode) {
      setValidationError("Please enter a unique document code.");
      return;
    }

    if (!/^[A-Z0-9_]+$/.test(trimmedCode)) {
      setValidationError("Unique identifier must contain only uppercase letters, numbers, and underscores.");
      return;
    }

    const trimmedSlug = folderSlug.trim().toLowerCase();
    if (!trimmedSlug) {
      setValidationError("Please enter a storage folder name.");
      return;
    }

    if (!/^[a-z0-9_-]+$/.test(trimmedSlug)) {
      setValidationError("Folder name must contain only lowercase letters, numbers, hyphens, and underscores.");
      return;
    }

    try {
      const payload: CreateDocumentTypeInput = {
        displayName: trimmedName,
        typeCode: trimmedCode,
        category,
        folderSlug: trimmedSlug,
        appliesTo,
        requirementLevel,
        requirementCode: requirementCode || null,
        issueDateRule,
        expiryDateRule,
        numberRule,
        allowsMultiple,
        sides,
        extractorCode: extractorCode || null,
        warnDays: Number(warnDays) || 30,
        sensitive,
        encryptNumber,
        maxSizeMb: Number(maxSizeMb) || 10,
        isActive,
      };

      await onSave(payload, documentType?.id);
      onClose();
    } catch (err: any) {
      setValidationError(err?.response?.data?.message || err?.message || "Failed to save document type.");
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col bg-background"
        data-testid="document-type-sheet"
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          {/* Header */}
          <SheetHeader className="px-6 py-5 border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <FileText className="size-5" />
              </div>
              <div>
                <SheetTitle className="text-lg font-bold text-foreground">
                  {isEditing ? `Edit: ${documentType?.displayName}` : "Add Document Type"}
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                  Configure display labels, compliance rules, automated reading, and storage requirements.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Form Body */}
          <div className="flex-1 px-6 py-6 space-y-6">
            {validationError && (
              <div
                role="alert"
                className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span className="font-medium">{validationError}</span>
              </div>
            )}

            {/* SECTION 1: Basic Information */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Layers className="size-3.5 text-primary" />
                General Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Document Name */}
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="display-name" className="text-xs font-semibold">
                    Document Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="display-name"
                    data-testid="input-display-name"
                    value={displayName}
                    onChange={(e) => handleDisplayNameChange(e.target.value)}
                    placeholder="e.g. Medical Fitness Certificate"
                    className="min-h-[44px] text-sm"
                    required
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Human-friendly label displayed on forms, upload sheets, and employee records.
                  </p>
                </div>

                {/* Unique Code */}
                <div className="space-y-1.5">
                  <Label htmlFor="type-code" className="text-xs font-semibold">
                    Document Identifier <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="type-code"
                    data-testid="input-type-code"
                    value={typeCode}
                    onChange={(e) => {
                      setManuallyChangedCode(true);
                      setTypeCode(e.target.value.toUpperCase());
                    }}
                    disabled={isEditing}
                    placeholder="e.g. MEDICAL_FITNESS"
                    className="min-h-[44px] font-mono text-xs uppercase"
                    required
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {isEditing
                      ? "Identifier is locked to preserve compliance and history references."
                      : "Unique uppercase code used internally for reporting."}
                  </p>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-xs font-semibold">
                    Category <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="category"
                    data-testid="select-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Groups documents into logical tabs and compliance reports.
                  </p>
                </div>

                {/* Storage Folder Name - with locked explanation */}
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="folder-slug" className="text-xs font-semibold flex items-center gap-1.5">
                      Storage Folder Name <span className="text-rose-500">*</span>
                      {isEditing && <Lock className="size-3 text-amber-600 dark:text-amber-400" />}
                    </Label>
                    {isEditing && (
                      <Badge variant="outline" className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200">
                        Locked after creation
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="folder-slug"
                    data-testid="input-folder-slug"
                    value={folderSlug}
                    onChange={(e) => {
                      setManuallyChangedSlug(true);
                      setFolderSlug(e.target.value.toLowerCase());
                    }}
                    disabled={isEditing}
                    placeholder="e.g. medical-fitness"
                    className={`min-h-[44px] font-mono text-xs ${
                      isEditing ? "bg-muted/70 cursor-not-allowed text-muted-foreground" : ""
                    }`}
                    required
                  />
                  {isEditing ? (
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <Lock className="size-3.5 shrink-0 mt-0.5 text-amber-600" />
                      <span>
                        The storage folder name cannot be changed because documents of this type are stored under this path in the file archive. Changing it would break references to stored files.
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Subdirectory name on the secure file storage server (lowercase, numbers, and hyphens).
                    </p>
                  )}
                </div>

                {/* Applies To */}
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="applies-to" className="text-xs font-semibold">
                    Applies To
                  </Label>
                  <select
                    id="applies-to"
                    data-testid="select-applies-to"
                    value={appliesTo}
                    onChange={(e) => setAppliesTo(e.target.value as AppliesTo)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="EMPLOYEE">Employees only</option>
                    <option value="FAMILY">Family members only</option>
                    <option value="BOTH">Both employees and family</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 2: Compliance & Onboarding Requirement */}
            <div className="space-y-4 pt-2 border-t border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Shield className="size-3.5 text-primary" />
                Compliance & Onboarding Rules
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Requirement Level */}
                <div className="space-y-1.5">
                  <Label htmlFor="requirement-level" className="text-xs font-semibold">
                    Requirement Level
                  </Label>
                  <select
                    id="requirement-level"
                    data-testid="select-requirement-level"
                    value={requirementLevel}
                    onChange={(e) => setRequirementLevel(e.target.value as RequirementLevel)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="OPTIONAL">Optional (can be uploaded anytime)</option>
                    <option value="MANDATORY">Mandatory (required to complete profile)</option>
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Mandatory documents block completion of Step 4 in employee creation.
                  </p>
                </div>

                {/* Core Onboarding Requirement Code */}
                <div className="space-y-1.5">
                  <Label htmlFor="requirement-code" className="text-xs font-semibold">
                    Fulfills Core Requirement
                  </Label>
                  <select
                    id="requirement-code"
                    data-testid="select-requirement-code"
                    value={requirementCode}
                    onChange={(e) => setRequirementCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="">None / Standalone Document</option>
                    <option value="IDENTITY_CARD">Emirates ID or National ID (IDENTITY_CARD)</option>
                    <option value="PASSPORT">Passport (PASSPORT)</option>
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Select if this document satisfies one of the system-level onboarding requirements.
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 3: Field Rules & Dates */}
            <div className="space-y-4 pt-2 border-t border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Calendar className="size-3.5 text-primary" />
                Field Rules & Verification
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Issue Date Rule */}
                <div className="space-y-1.5">
                  <Label htmlFor="issue-date-rule" className="text-xs font-semibold">
                    Valid From (Issue Date)
                  </Label>
                  <select
                    id="issue-date-rule"
                    data-testid="select-issue-date-rule"
                    value={issueDateRule}
                    onChange={(e) => setIssueDateRule(e.target.value as DocumentRule)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="REQUIRED">Required</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="NONE">Not applicable</option>
                  </select>
                </div>

                {/* Expiry Date Rule */}
                <div className="space-y-1.5">
                  <Label htmlFor="expiry-date-rule" className="text-xs font-semibold">
                    Expiry Date
                  </Label>
                  <select
                    id="expiry-date-rule"
                    data-testid="select-expiry-date-rule"
                    value={expiryDateRule}
                    onChange={(e) => setExpiryDateRule(e.target.value as DocumentRule)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="REQUIRED">Required</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="NONE">Not applicable</option>
                  </select>
                </div>

                {/* Document Number Rule */}
                <div className="space-y-1.5">
                  <Label htmlFor="number-rule" className="text-xs font-semibold">
                    Document Number
                  </Label>
                  <select
                    id="number-rule"
                    data-testid="select-number-rule"
                    value={numberRule}
                    onChange={(e) => setNumberRule(e.target.value as DocumentRule)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value="REQUIRED">Required</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="NONE">Not applicable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Automated Date Reading */}
                <div className="space-y-1.5">
                  <Label htmlFor="extractor-code" className="text-xs font-semibold">
                    Automated Date Reading (AI / OCR)
                  </Label>
                  <select
                    id="extractor-code"
                    data-testid="select-extractor-code"
                    value={extractorCode}
                    onChange={(e) => setExtractorCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    {EXTRACTOR_OPTIONS.map((ext) => (
                      <option key={ext.value} value={ext.value}>
                        {ext.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Extractor automatically scans the uploaded file and suggests dates.
                  </p>
                </div>

                {/* Expiry Warning Window */}
                <div className="space-y-1.5">
                  <Label htmlFor="warn-days" className="text-xs font-semibold">
                    Expiry Warning Window (Days)
                  </Label>
                  <Input
                    id="warn-days"
                    data-testid="input-warn-days"
                    type="number"
                    min={0}
                    max={365}
                    value={warnDays}
                    onChange={(e) => setWarnDays(parseInt(e.target.value, 10) || 0)}
                    disabled={expiryDateRule === "NONE"}
                    className="min-h-[44px] text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Days before expiry when system alerts HR with "Expiring Soon" chip.
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 4: Storage, Sides & Security */}
            <div className="space-y-4 pt-2 border-t border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Lock className="size-3.5 text-primary" />
                Format, Sides & Security
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Sides */}
                <div className="space-y-1.5">
                  <Label htmlFor="sides" className="text-xs font-semibold">
                    Document Sides
                  </Label>
                  <select
                    id="sides"
                    data-testid="select-sides"
                    value={sides}
                    onChange={(e) => setSides((parseInt(e.target.value, 10) === 2 ? 2 : 1) as 1 | 2)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value={1}>1 Side (Single file / page)</option>
                    <option value={2}>2 Sides (Front and back required)</option>
                  </select>
                </div>

                {/* Max Size */}
                <div className="space-y-1.5">
                  <Label htmlFor="max-size" className="text-xs font-semibold">
                    Maximum File Size
                  </Label>
                  <select
                    id="max-size"
                    data-testid="select-max-size"
                    value={maxSizeMb}
                    onChange={(e) => setMaxSizeMb(parseInt(e.target.value, 10) || 10)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                  >
                    <option value={5}>5 MB (standard photos)</option>
                    <option value={10}>10 MB (standard documents)</option>
                    <option value={20}>20 MB (large multi-page scans)</option>
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-2">
                {/* Sensitive Visibility */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="space-y-0.5">
                    <Label htmlFor="toggle-sensitive" className="text-xs font-semibold cursor-pointer">
                      Restricted Visibility (Sensitive)
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Only users with Sensitive Document View permission can inspect these documents.
                    </p>
                  </div>
                  <Switch
                    id="toggle-sensitive"
                    data-testid="toggle-sensitive"
                    checked={sensitive}
                    onCheckedChange={setSensitive}
                  />
                </div>

                {/* Encrypt Number */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="space-y-0.5">
                    <Label htmlFor="toggle-encrypt-number" className="text-xs font-semibold cursor-pointer">
                      Encrypt & Mask Document Number
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Stored with AES-256 envelope encryption and masked on screen (••••1234).
                    </p>
                  </div>
                  <Switch
                    id="toggle-encrypt-number"
                    data-testid="toggle-encrypt-number"
                    checked={encryptNumber}
                    onCheckedChange={setEncryptNumber}
                  />
                </div>

                {/* Allow Multiple */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="space-y-0.5">
                    <Label htmlFor="toggle-allows-multiple" className="text-xs font-semibold cursor-pointer">
                      Allow Multiple Active Documents
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Allows employees to hold multiple valid documents of this type simultaneously.
                    </p>
                  </div>
                  <Switch
                    id="toggle-allows-multiple"
                    data-testid="toggle-allows-multiple"
                    checked={allowsMultiple}
                    onCheckedChange={setAllowsMultiple}
                  />
                </div>

                {/* Active Status */}
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="space-y-0.5">
                    <Label htmlFor="toggle-is-active" className="text-xs font-semibold cursor-pointer">
                      Active Status
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      When inactive, this document type is hidden from upload pickers and forms.
                    </p>
                  </div>
                  <Switch
                    id="toggle-is-active"
                    data-testid="toggle-is-active"
                    checked={isActive}
                    onCheckedChange={setIsActive}
                  />
                </div>
              </div>
            </div>

            {/* LIVE "WHAT THIS CHANGES" SUMMARY */}
            <div
              className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2.5"
              data-testid="live-changes-summary"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Sparkles className="size-4" />
                <span>What this configuration changes in the system:</span>
              </div>
              <ul className="space-y-1.5 text-xs text-foreground/90">
                {liveSummaryItems.map((item, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2 ${
                      item.highlight ? "font-semibold text-primary" : ""
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer */}
          <SheetFooter className="px-6 py-4 border-t border-border sticky bottom-0 bg-background/95 backdrop-blur z-10 flex flex-row items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[44px] px-5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              data-testid="save-document-type-btn"
              className="min-h-[44px] px-6 font-semibold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Create Document Type"
              )}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

