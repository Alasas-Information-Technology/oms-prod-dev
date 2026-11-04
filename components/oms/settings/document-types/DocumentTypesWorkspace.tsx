"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Shield,
  Layers,
  Sparkles,
  Lock,
  Edit2,
  Trash2,
  RefreshCw,
  Power,
  ChevronRight,
  Eye,
  Info,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { DEFAULT_FALLBACK_REGISTRY } from "@/lib/employee-documents/evaluator";
import type {
  DocumentType,
  DocumentCategory,
  CreateDocumentTypeInput,
  UpdateDocumentTypeInput,
} from "@/lib/employee-documents/types";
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
    data: documentTypes = DEFAULT_FALLBACK_REGISTRY,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useDocumentTypes(includeInactive);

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
    <div
      className="p-6 md:p-8 max-w-7xl mx-auto space-y-6"
      data-testid="document-types-workspace"
    >
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/app/settings" className="hover:text-foreground transition-colors">
          Settings
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground font-medium">Document Types</span>
      </nav>

      {/* Header & Primary Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <FileText className="size-7 text-primary" />
            Document Types Registry
          </h1>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            Configure employee document categories, mandatory onboarding requirements, automated date reading with AI/MRZ, and expiry alert windows.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="min-h-[44px] px-3 gap-1.5 text-xs"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`}
            />
            Refresh
          </Button>

          <Button
            onClick={handleOpenAdd}
            data-testid="add-document-type-btn"
            className="min-h-[44px] px-5 gap-2 text-xs font-semibold shadow-sm"
          >
            <Plus className="size-4" />
            Add Document Type
          </Button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Total Document Types
          </p>
          <p className="text-2xl font-bold text-foreground mt-1">
            {metrics.total}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {metrics.active} currently active
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Mandatory for Onboarding
          </p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {metrics.mandatory}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Required to create employee
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Automated Date Reading
          </p>
          <p className="text-2xl font-bold text-primary mt-1">
            {metrics.automated}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            MRZ & OCR verified
          </p>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Active in Forms
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {metrics.active}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Available in upload pickers
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl border border-border bg-card flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by document name or code..."
              className="pl-9 min-h-[44px] text-xs bg-background"
              data-testid="search-document-types"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
            data-testid="filter-category"
          >
            <option value="ALL">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([cat, { label }]) => (
              <option key={cat} value={cat}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Show Inactive Toggle */}
        <div className="flex items-center gap-2.5 shrink-0 px-2">
          <Switch
            id="include-inactive-toggle"
            checked={includeInactive}
            onCheckedChange={setIncludeInactive}
            data-testid="toggle-include-inactive"
          />
          <label
            htmlFor="include-inactive-toggle"
            className="text-xs font-medium text-muted-foreground cursor-pointer select-none"
          >
            Show inactive types
          </label>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="w-[260px] text-xs font-bold text-foreground">
                Document Name
              </TableHead>
              <TableHead className="w-[170px] text-xs font-bold text-foreground">
                Category
              </TableHead>
              <TableHead className="w-[180px] text-xs font-bold text-foreground">
                Onboarding Rule
              </TableHead>
              <TableHead className="w-[160px] text-xs font-bold text-foreground">
                Dates Required
              </TableHead>
              <TableHead className="w-[150px] text-xs font-bold text-foreground">
                Automated Reading
              </TableHead>
              <TableHead className="w-[120px] text-xs font-bold text-foreground">
                Expiry Alert
              </TableHead>
              <TableHead className="w-[100px] text-xs font-bold text-foreground text-center">
                Active
              </TableHead>
              <TableHead className="w-[110px] text-xs font-bold text-foreground text-right pr-6">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTypes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-44 text-center text-xs text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <FileText className="size-8 text-muted-foreground/50" />
                    <p className="font-medium text-foreground">No document types found</p>
                    <p className="text-[11px] max-w-sm">
                      {searchQuery
                        ? `No results matching "${searchQuery}". Try adjusting your search query or filters.`
                        : "No document types registered yet. Click 'Add Document Type' to create one."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredTypes.map((type) => {
                const isSystem = Boolean(type.isSystem);
                const categoryConfig =
                  CATEGORY_LABELS[type.category] || CATEGORY_LABELS.OTHER;

                return (
                  <TableRow
                    key={type.id || type.typeCode}
                    className="hover:bg-muted/30 transition-colors"
                    data-testid={`row-${type.typeCode}`}
                  >
                    {/* Document Name & Code */}
                    <TableCell className="align-middle">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground text-xs">
                            {type.displayName}
                          </span>
                          {isSystem && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200"
                            >
                              System
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="font-mono text-[10px] bg-muted px-1.5 py-0.5 rounded">
                            {type.typeCode}
                          </span>
                          <span>•</span>
                          <span>{type.sides === 2 ? "2 sides" : "1 side"}</span>
                          {type.sensitive && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                                <Lock className="size-2.5" />
                                Sensitive
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Category */}
                    <TableCell className="align-middle">
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-medium px-2 py-0.5 ${categoryConfig.color}`}
                      >
                        {categoryConfig.label}
                      </Badge>
                    </TableCell>

                    {/* Onboarding Requirement */}
                    <TableCell className="align-middle">
                      <div className="space-y-0.5 text-xs">
                        {type.requirementLevel === "MANDATORY" ? (
                          <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>
                              {type.requirementCode === "IDENTITY_CARD"
                                ? "Identity Card (Required)"
                                : type.requirementCode === "PASSPORT"
                                ? "Passport (Required)"
                                : "Mandatory"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Optional</span>
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          {type.appliesTo === "FAMILY"
                            ? "Family only"
                            : type.appliesTo === "BOTH"
                            ? "Employees & Family"
                            : "Employees only"}
                        </p>
                      </div>
                    </TableCell>

                    {/* Dates Required */}
                    <TableCell className="align-middle">
                      <div className="space-y-0.5 text-xs">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-muted-foreground">Expiry:</span>
                          <span
                            className={`font-medium ${
                              type.expiryDateRule === "REQUIRED"
                                ? "text-foreground font-semibold"
                                : "text-muted-foreground"
                            }`}
                          >
                            {type.expiryDateRule === "REQUIRED"
                              ? "Required"
                              : type.expiryDateRule === "OPTIONAL"
                              ? "Optional"
                              : "None"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <span>Issue:</span>
                          <span>
                            {type.issueDateRule === "REQUIRED"
                              ? "Required"
                              : type.issueDateRule === "OPTIONAL"
                              ? "Optional"
                              : "None"}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Extractor */}
                    <TableCell className="align-middle">
                      {type.extractorCode ? (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                          <Sparkles className="size-3.5 shrink-0" />
                          <span>
                            {type.extractorCode === "UAE_EID"
                              ? "Emirates ID (AI)"
                              : type.extractorCode === "MRZ_TD3"
                              ? "Passport MRZ"
                              : "Generic Dates"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Manual</span>
                      )}
                    </TableCell>

                    {/* Expiry Window */}
                    <TableCell className="align-middle text-xs">
                      {type.expiryDateRule !== "NONE" && type.warnDays > 0 ? (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="size-3.5 text-amber-600 dark:text-amber-400" />
                          <span>{type.warnDays} days</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </TableCell>

                    {/* Active Toggle */}
                    <TableCell className="align-middle text-center">
                      <Switch
                        checked={type.isActive}
                        onCheckedChange={(checked) => handleToggleActive(type, checked)}
                        data-testid={`toggle-active-${type.typeCode}`}
                        aria-label={`Toggle active for ${type.displayName}`}
                      />
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="align-middle text-right pr-6">
                      <div className="flex items-center justify-end gap-1">
                        {/* Edit Button */}
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenEdit(type)}
                                data-testid={`edit-${type.typeCode}`}
                                className="h-8 w-8 p-0"
                                aria-label={`Edit ${type.displayName}`}
                              >
                                <Edit2 className="size-3.5 text-muted-foreground hover:text-foreground" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit document type</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        {/* Delete Button */}
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteTarget(type)}
                                disabled={isSystem}
                                data-testid={`delete-${type.typeCode}`}
                                className={`h-8 w-8 p-0 ${
                                  isSystem
                                    ? "opacity-40 cursor-not-allowed"
                                    : "text-muted-foreground hover:text-rose-600"
                                }`}
                                aria-label={`Delete ${type.displayName}`}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {isSystem
                                ? "System types cannot be deleted to preserve compliance"
                                : "Delete custom document type"}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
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

