"use client";

import React, { useState, useMemo } from "react";
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  ChevronDown,
  Layers,
  Sparkles,
  Lock,
  Edit2,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePermission } from "@/hooks/usePermission";
import {
  useDocumentTypes,
  useCreateDocumentTypeMutation,
  useUpdateDocumentTypeMutation,
  useDeleteDocumentTypeMutation,
} from "@/lib/employee-documents/hooks";
import type {
  DocumentType,
  DocumentCategory,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
} from "@/lib/employee-documents/types";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsHeading, SettingsSummary, settingsColumnsClass, settingsToolbarClass, settingsWorkspaceClass } from "../SettingsWorkspace";
import { DocumentTypeSheet } from "./DocumentTypeSheet";
import { DeactivateModal } from "./DeactivateModal";
import { DeleteDocumentTypeModal } from "./DeleteDocumentTypeModal";

const CATEGORY_LABELS: Record<DocumentCategory, { label: string; color: string }> = {
  IDENTITY: {
    label: "Identity & Passports",
    color: "bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  },
  IMMIGRATION: {
    label: "Immigration & Visas",
    color: "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  EMPLOYMENT: {
    label: "Employment & Contracts",
    color: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  EDUCATION: {
    label: "Education & Qualifications",
    color: "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  HEALTH: {
    label: "Health & Medical",
    color: "bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800",
  },
  HOUSING: {
    label: "Housing & Tenancy",
    color: "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
  },
  OTHER: {
    label: "Other Documents",
    color: "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  },
};

export function DocumentTypesWorkspace() {
  const { can, isSuperAdmin } = usePermission();
  const canManage =
    isSuperAdmin ||
    can("EMPLOYEE_DOCUMENT_TYPE_MANAGE") ||
    can("EMPLOYEE_FILES_ADMIN");

  // Query & Mutations
  const [includeInactive, setIncludeInactive] = useState(true);
  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useDocumentTypes(includeInactive);

  const documentTypes = data ?? [];

  const createMutation = useCreateDocumentTypeMutation();
  const updateMutation = useUpdateDocumentTypeMutation();
  const deleteMutation = useDeleteDocumentTypeMutation();

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Modals & Sheets state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingType, setEditingType] = useState<DocumentType | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<DocumentType | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentType | null>(null);

  // Filtered document types
  const filteredTypes = useMemo(() => {
    return documentTypes.filter((type) => {
      // Category filter
      if (selectedCategory !== "ALL" && type.category !== selectedCategory) {
        return false;
      }
      // Active filter
      if (!includeInactive && !type.isActive) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = type.displayName.toLowerCase().includes(query);
        const matchesCode = type.typeCode.toLowerCase().includes(query);
        const matchesCategory = (type.category || "").toLowerCase().includes(query);
        const matchesSlug = (type.folderSlug || "").toLowerCase().includes(query);
        return matchesName || matchesCode || matchesCategory || matchesSlug;
      }
      return true;
    });
  }, [documentTypes, selectedCategory, includeInactive, searchQuery]);

  // KPI Metrics
  const metrics = useMemo(() => {
    const total = documentTypes.length;
    const mandatory = documentTypes.filter(
      (t) => t.requirementLevel === "MANDATORY"
    ).length;
    const automated = documentTypes.filter((t) => Boolean(t.extractorCode)).length;
    const active = documentTypes.filter((t) => t.isActive).length;
    return { total, mandatory, automated, active };
  }, [documentTypes]);

  // Handlers
  const handleOpenAdd = () => {
    setEditingType(null);
    setSheetOpen(true);
  };

  const handleOpenEdit = (type: DocumentType) => {
    setEditingType(type);
    setSheetOpen(true);
  };

  const handleSaveType = async (
    input: CreateDocumentTypeInput | UpdateDocumentTypeInput,
    id?: string
  ) => {
    if (id) {
      await updateMutation.mutateAsync({ id, input });
    } else {
      await createMutation.mutateAsync(input as CreateDocumentTypeInput);
    }
    await refetch();
  };

  const handleToggleActive = async (type: DocumentType, nextActive: boolean) => {
    if (!nextActive) {
      // Prompt user with confirmation modal when turning off
      setDeactivateTarget(type);
    } else {
      // Direct activation
      await updateMutation.mutateAsync({
        id: type.id,
        input: { isActive: true },
      });
      await refetch();
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    await updateMutation.mutateAsync({
      id: deactivateTarget.id,
      input: { isActive: false },
    });
    setDeactivateTarget(null);
    await refetch();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
    await refetch();
  };

  if (!canManage) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-600 flex items-center justify-center shrink-0">
            <Lock className="size-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-amber-950 dark:text-amber-200">
              Access Restricted
            </h2>
            <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
              Managing document types requires the{" "}
              <code className="font-mono bg-amber-100/80 dark:bg-amber-900/60 px-1 py-0.5 rounded">
                EMPLOYEE_DOCUMENT_TYPE_MANAGE
              </code>{" "}
              permission. Please contact your system administrator if you require access to configure employee document compliance settings.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={settingsWorkspaceClass} data-testid="document-types-workspace">
      <SettingsHeading
        title="Document types registry"
        description="Manage employee document categories, onboarding rules, date extraction, and expiry alerts."
        action={<Button className="bg-foreground text-background hover:bg-foreground/90" onClick={handleOpenAdd} data-testid="add-document-type-btn"><Plus aria-hidden="true" />Add document type</Button>}
      />

      <div className={settingsColumnsClass}>
        <section aria-label="Document type registry" className="min-w-0 space-y-4">
          <div role="group" aria-label="Document type filters" className={settingsToolbarClass}>
            <div className="relative min-w-0 basis-full sm:basis-48 sm:grow">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search document types" value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
                placeholder="Search by name or code" className="h-8 min-h-0 bg-card pl-9 text-xs" data-testid="search-document-types" />
            </div>
            <select aria-label="Document category" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)}
              className="h-8 max-w-full rounded-md border border-border bg-card px-2.5 text-xs focus-visible:ring-2 focus-visible:ring-primary" data-testid="filter-category">
              <option value="ALL">All categories</option>
              {Object.entries(CATEGORY_LABELS).map(([category, { label }]) => (
                <option key={category} value={category}>{label}</option>
              ))}
            </select>
            <div className="flex items-center gap-2 px-1">
              <Switch id="include-inactive-toggle" checked={includeInactive} onCheckedChange={setIncludeInactive} data-testid="toggle-include-inactive" />
              <label htmlFor="include-inactive-toggle" className="cursor-pointer text-xs text-muted-foreground">Show inactive types</label>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => void refetch()} disabled={isFetching} aria-label="Refresh document types" title="Refresh document types">
              <RefreshCw className={isFetching ? "motion-safe:animate-spin" : undefined} />
            </Button>
          </div>

          {isFetching && <p role="status" className="sr-only">{isLoading ? "Loading document types" : "Updating document types"}</p>}
          {isError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">Could not load document types. Use Refresh to try again.</p>}
          {isLoading ? <Skeleton className="h-48 w-full rounded-xl" /> : data && (
            filteredTypes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                {searchQuery || selectedCategory !== "ALL" || !includeInactive
                  ? "No document types match these filters."
                  : "No document types registered yet."}
              </p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,32rem),1fr))] items-start gap-3">
                {filteredTypes.map(type => {
                  const category = CATEGORY_LABELS[type.category] ?? CATEGORY_LABELS.OTHER;
                  const onboarding = type.requirementLevel !== "MANDATORY" ? "Optional"
                    : type.requirementCode === "IDENTITY_CARD" ? "Identity card required"
                    : type.requirementCode === "PASSPORT" ? "Passport required" : "Mandatory";
                  const appliesTo = type.appliesTo === "FAMILY" ? "Family only"
                    : type.appliesTo === "BOTH" ? "Employees and family" : "Employees only";
                  const extractor = type.extractorCode === "UAE_EID" ? "Emirates ID (AI)"
                    : type.extractorCode === "MRZ_TD3" ? "Passport MRZ" : type.extractorCode ? "Generic dates" : "Manual";
                  const rules = [
                    ["Expiry date", type.expiryDateRule.toLowerCase()],
                    ["Issue date", type.issueDateRule.toLowerCase()],
                    ["Date reading", extractor],
                    ["Expiry alert", type.expiryDateRule !== "NONE" && type.warnDays > 0 ? `${type.warnDays} days` : "None"],
                  ];

                  return (
                    <article key={type.id || type.typeCode} data-testid={`row-${type.typeCode}`} className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={category.color}>{category.label}</Badge>
                        {type.isSystem && <span className="text-xs text-muted-foreground">System</span>}
                        {type.sensitive && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock aria-hidden="true" className="size-3" />Sensitive</span>}
                      </div>
                      <div>
                        <h2 className="break-words text-lg font-semibold tracking-tight">{type.displayName}</h2>
                        <p className="mt-1 break-words text-xs text-muted-foreground">
                          <span className="font-mono">{type.typeCode}</span> · {type.sides === 2 ? "2 sides" : "1 side"}
                        </p>
                      </div>
                      <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{onboarding}</span> · {appliesTo}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                        <label className="flex items-center gap-2 text-xs">
                          <Switch checked={type.isActive} onCheckedChange={checked => void handleToggleActive(type, checked)}
                            data-testid={`toggle-active-${type.typeCode}`} aria-label={`Toggle active for ${type.displayName}`} />
                          {type.isActive ? "Active" : "Inactive"}
                        </label>
                        <div className="flex items-center gap-1">
                          <Button type="button" size="sm" variant="outline" onClick={() => handleOpenEdit(type)}
                            data-testid={`edit-${type.typeCode}`} aria-label={`Edit ${type.displayName}`}><Edit2 aria-hidden="true" />Edit</Button>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={type.isSystem ? 0 : undefined}>
                                  <Button type="button" size="sm" variant="ghost" disabled={type.isSystem} onClick={() => setDeleteTarget(type)}
                                    data-testid={`delete-${type.typeCode}`} aria-label={`Delete ${type.displayName}`}><Trash2 aria-hidden="true" /></Button>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>{type.isSystem ? "System types cannot be deleted" : "Delete custom document type"}</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </div>
                      <details className="group">
                        <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                          Date and expiry rules <ChevronDown aria-hidden="true" className="size-3.5 motion-safe:transition-transform group-open:rotate-180" />
                        </summary>
                        <dl className="mt-2 grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-sm">
                          {rules.map(([label, value]) => (
                            <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="first-letter:uppercase">{value}</dd></div>
                          ))}
                        </dl>
                      </details>
                    </article>
                  );
                })}
              </div>
            )
          )}
        </section>
        <SettingsSummary title="Registry overview" rows={[
          { label: "Document types", value: data ? metrics.total : "—", icon: <FileText /> },
          { label: "Active in forms", value: data ? metrics.active : "—", icon: <CheckCircle2 /> },
          { label: "Mandatory for onboarding", value: data ? metrics.mandatory : "—", icon: <Lock /> },
          { label: "Automated date reading", value: data ? metrics.automated : "—", icon: <Sparkles /> },
        ]} />
      </div>

      {/* Edit / Add Sheet */}
      <DocumentTypeSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        documentType={editingType}
        onSave={handleSaveType}
        isSaving={createMutation.isPending || updateMutation.isPending}
      />

      {/* Deactivate Confirmation Modal */}
      <DeactivateModal
        isOpen={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        documentType={deactivateTarget}
        onConfirm={handleConfirmDeactivate}
        isUpdating={updateMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <DeleteDocumentTypeModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        documentType={deleteTarget}
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
        onOpenDeactivate={(docType) => setDeactivateTarget(docType)}
      />
    </div>
  );
}

