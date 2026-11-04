"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  AlertTriangle,
  AlertCircle,
  WifiOff,
  RefreshCw,
  Clock,
} from "lucide-react";
import { RequirementBanner } from "./RequirementBanner";
import { RequiredDocumentCards } from "./RequiredDocumentCards";
import { OtherDocumentsList } from "./OtherDocumentsList";
import { AddDocumentSheet } from "./AddDocumentSheet";
import { CorrectDetailsModal } from "./CorrectDetailsModal";
import { RemoveDocumentModal } from "./RemoveDocumentModal";
import { VersionsDrawer } from "./VersionsDrawer";
import { ViewDocumentModal } from "./ViewDocumentModal";
import { EmployeeDocumentsSkeleton } from "./EmployeeDocumentsSkeleton";
import {
  useDocumentTypes,
  useEmployeeDocuments,
  useRequirements,
} from "@/lib/employee-documents/hooks";
import {
  evaluateClientRequirements,
  DEFAULT_FALLBACK_REGISTRY,
} from "@/lib/employee-documents/evaluator";
import { usePermission } from "@/hooks/usePermission";
import type {
  EmployeeDocumentItem,
  DocumentType,
  EvaluatedRequirement,
  DocumentVersionItem,
} from "@/lib/employee-documents/types";

export interface EmployeeDocumentsSectionProps {
  mode: "create" | "edit" | "view";
  employeeId?: string;
  draftDocuments?: any[];
  onDraftDocumentsChange?: (docs: any[]) => void;
  canManage?: boolean;
  canViewSensitive?: boolean;
  initialOpenType?: string | null;
  onInitialOpenHandled?: () => void;
  className?: string;
}

/**
 * Unified Employee Documents Section
 * Shared across Create Wizard Step 4, Edit Employee page, and Detail Page Documents Tab.
 * Conforming to Spec Sections 8.1, 8.2, 8.3, 8.5.
 */
export const EmployeeDocumentsSection: React.FC<EmployeeDocumentsSectionProps> = ({
  mode,
  employeeId,
  draftDocuments = [],
  onDraftDocumentsChange,
  canManage: controlledCanManage,
  canViewSensitive: controlledCanViewSensitive,
  initialOpenType,
  onInitialOpenHandled,
  className = "",
}) => {
  const { can } = usePermission();

  // Derive permissions (CLAUDE.md: gated on permission strings)
  const canManage =
    controlledCanManage !== undefined
      ? controlledCanManage
      : mode === "create" || can("EMPLOYEE_DOCUMENT_MANAGE");

  const canViewSensitive =
    controlledCanViewSensitive !== undefined
      ? controlledCanViewSensitive
      : can("EMPLOYEE_SENSITIVE_VIEW");

  // Registry Types Query
  const {
    data: registryTypes = DEFAULT_FALLBACK_REGISTRY,
    isLoading: typesLoading,
    isError: typesError,
    refetch: refetchTypes,
  } = useDocumentTypes();

  // Documents & Requirements queries for edit/view modes
  const {
    data: serverDocuments = [],
    isLoading: docsLoading,
    isError: docsError,
    refetch: refetchDocs,
  } = useEmployeeDocuments(
    mode !== "create" && employeeId ? employeeId : undefined
  );

  const {
    data: serverRequirements = [],
    isLoading: reqsLoading,
    refetch: refetchReqs,
  } = useRequirements(
    mode !== "create" && employeeId ? employeeId : undefined
  );

  // Offline detection
  const [isOffline, setIsOffline] = useState(false);
  useEffect(() => {
    setIsOffline(typeof navigator !== "undefined" && !navigator.onLine);
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Compute active documents
  const activeDocuments: EmployeeDocumentItem[] = useMemo(() => {
    if (mode === "create") {
      return (draftDocuments || []).map((d: any) => ({
        slotId: d.slotId || d.id,
        documentId: d.id,
        typeCode: d.typeCode || d.documentType,
        displayName: d.displayName || d.documentType,
        category: d.category || "IDENTITY",
        documentNumberMasked: d.documentNumber,
        issueDate: d.issueDate,
        expiryDate: d.expiryDate,
        placeIssued: d.placeIssued,
        expiryState: d.expiryState || "VALID",
        daysRemaining: d.daysRemaining,
        versionNo: d.versionNo || 1,
        versionCount: 1,
        dateSource: d.dateSource || "MANUAL",
        fileId: d.fileId || d.stagingId,
        fileName: d.fileName,
        fileSize: d.fileSize,
        sensitive: d.sensitive || false,
        subject: d.subject || { kind: "EMPLOYEE" },
        createdAt: d.createdAt,
      }));
    }
    return Array.isArray(serverDocuments)
      ? serverDocuments
      : Array.isArray((serverDocuments as any)?.employee)
      ? [...(serverDocuments as any).employee]
      : [];
  }, [mode, draftDocuments, serverDocuments]);

  // Compute requirement evaluations
  const activeRequirements: EvaluatedRequirement[] = useMemo(() => {
    if (mode === "create") {
      const evalResult = evaluateClientRequirements(
        activeDocuments,
        registryTypes
      );
      return evalResult.requirements;
    }
    return Array.isArray(serverRequirements)
      ? serverRequirements
      : Array.isArray((serverRequirements as any)?.requirements)
      ? (serverRequirements as any).requirements
      : [];
  }, [mode, activeDocuments, registryTypes, serverRequirements]);

  // Check draft staging TTL (Spec 8.2: 7 days TTL)
  const expiredDraftDocs = useMemo(() => {
    if (mode !== "create") return [];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return activeDocuments.filter((d) => {
      if (!d.fileId) return false;
      const created = (d as any).createdAt ? new Date((d as any).createdAt).getTime() : 0;
      return created > 0 && created < sevenDaysAgo;
    });
  }, [mode, activeDocuments]);

  // Modal & Drawer State
  const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
  const [addSheetTypeCode, setAddSheetTypeCode] = useState<string | null>(null);
  const [replacingDoc, setReplacingDoc] = useState<EmployeeDocumentItem | null>(null);

  const [isCorrectModalOpen, setIsCorrectModalOpen] = useState(false);
  const [selectedForCorrect, setSelectedForCorrect] = useState<EmployeeDocumentItem | null>(null);

  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [selectedForRemove, setSelectedForRemove] = useState<EmployeeDocumentItem | null>(null);

  const [isVersionsDrawerOpen, setIsVersionsDrawerOpen] = useState(false);
  const [selectedForVersions, setSelectedForVersions] = useState<EmployeeDocumentItem | null>(null);

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedForView, setSelectedForView] = useState<EmployeeDocumentItem | null>(null);
  const [viewVersionItem, setViewVersionItem] = useState<DocumentVersionItem | null>(null);

  // Handle deep-link opening (e.g. from To-do items in detail header or overview)
  useEffect(() => {
    if (initialOpenType && canManage) {
      setAddSheetTypeCode(initialOpenType);
      setReplacingDoc(null);
      setIsAddSheetOpen(true);
      onInitialOpenHandled?.();
    }
  }, [initialOpenType, canManage, onInitialOpenHandled]);

  // Action handlers
  const handleOpenAdd = (typeCode?: string) => {
    setAddSheetTypeCode(typeCode || null);
    setReplacingDoc(null);
    setIsAddSheetOpen(true);
  };

  const handleOpenReplace = (doc: EmployeeDocumentItem) => {
    setReplacingDoc(doc);
    setAddSheetTypeCode(doc.typeCode);
    setIsAddSheetOpen(true);
  };

  const handleOpenCorrect = (doc: EmployeeDocumentItem) => {
    setSelectedForCorrect(doc);
    setIsCorrectModalOpen(true);
  };

  const handleOpenRemove = (doc: EmployeeDocumentItem) => {
    setSelectedForRemove(doc);
    setIsRemoveModalOpen(true);
  };

  const handleOpenVersions = (doc: EmployeeDocumentItem) => {
    setSelectedForVersions(doc);
    setIsVersionsDrawerOpen(true);
  };

  const handleOpenView = (doc: EmployeeDocumentItem) => {
    setSelectedForView(doc);
    setViewVersionItem(null);
    setIsViewModalOpen(true);
  };

  const handleViewVersion = (version: DocumentVersionItem) => {
    setViewVersionItem(version);
    setIsViewModalOpen(true);
  };

  // Draft updates for Create mode
  const handleDocumentSaved = (savedDoc: any) => {
    if (mode === "create") {
      const existing = [...draftDocuments];
      // Replace if slot matches or type matches single-document requirement
      const idx = existing.findIndex(
        (d) =>
          (d.slotId && d.slotId === savedDoc.slotId) ||
          d.typeCode === savedDoc.typeCode
      );
      if (idx >= 0) {
        existing[idx] = savedDoc;
      } else {
        existing.push(savedDoc);
      }
      onDraftDocumentsChange?.(existing);
    } else {
      refetchDocs();
      refetchReqs();
    }
  };

  const handleDocumentRemoved = (slotId: string) => {
    if (mode === "create") {
      const filtered = draftDocuments.filter(
        (d) => (d.slotId || d.id) !== slotId
      );
      onDraftDocumentsChange?.(filtered);
    } else {
      refetchDocs();
      refetchReqs();
    }
  };

  // Loading state
  const isLoading =
    mode !== "create" ? docsLoading || reqsLoading || typesLoading : typesLoading;

  if (isLoading) {
    return <EmployeeDocumentsSkeleton />;
  }

  // Storage / Backend unavailable error state
  if (mode !== "create" && (docsError || typesError)) {
    return (
      <div
        role="alert"
        className="p-8 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/20 text-center space-y-3"
      >
        <AlertTriangle className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
            Documents are temporarily unavailable
          </p>
          <p className="text-xs text-amber-800 dark:text-amber-300 max-w-sm mx-auto">
            Try again in a moment. Our servers are reconnecting to secure storage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            refetchDocs();
            refetchReqs();
            refetchTypes();
          }}
          className="min-h-[44px] px-4 py-2 text-xs font-semibold text-amber-900 bg-white border border-amber-300 rounded-lg shadow-2xs hover:bg-amber-50"
        >
          Retry connection
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`} data-testid="employee-documents-module">
      {/* Offline Alert */}
      {isOffline && (
        <div
          role="status"
          className="p-3.5 rounded-xl border border-slate-300 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs flex items-center gap-2.5 shadow-2xs"
        >
          <WifiOff className="w-4 h-4 text-slate-500 shrink-0" />
          <span>You are currently offline. Cached documents remain visible; new uploads will resume once reconnected.</span>
        </div>
      )}

      {/* Expired Staging TTL Alert in Create Mode */}
      {expiredDraftDocs.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 text-xs flex items-start gap-3"
        >
          <Clock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-sm">
              Staged document expired
            </p>
            <p className="text-xs leading-relaxed">
              This file was removed after 7 days. Add it again before completing employee creation.
            </p>
          </div>
        </div>
      )}

      {/* 1. Requirement Banner */}
      <RequirementBanner
        requirements={activeRequirements}
        onAddRequirement={canManage ? handleOpenAdd : undefined}
      />

      {/* 2. Required Documents Cards (Emirates ID / National ID & Passport) */}
      <RequiredDocumentCards
        documents={activeDocuments}
        requirements={activeRequirements}
        registryTypes={registryTypes}
        canManage={canManage}
        canViewSensitive={canViewSensitive}
        onUpload={handleOpenAdd}
        onView={handleOpenView}
        onReplace={handleOpenReplace}
        onVersions={handleOpenVersions}
        onCorrectDetails={handleOpenCorrect}
        onRemove={handleOpenRemove}
      />

      {/* 3. Other Documents List */}
      <OtherDocumentsList
        documents={activeDocuments}
        registryTypes={registryTypes}
        canManage={canManage}
        canViewSensitive={canViewSensitive}
        onAddDocument={() => handleOpenAdd()}
        onView={handleOpenView}
        onReplace={handleOpenReplace}
        onVersions={handleOpenVersions}
        onCorrectDetails={handleOpenCorrect}
        onRemove={handleOpenRemove}
      />

      {/* 4. Add / Replace Document Sheet */}
      <AddDocumentSheet
        isOpen={isAddSheetOpen}
        onClose={() => setIsAddSheetOpen(false)}
        mode={mode === "create" ? "create" : "edit"}
        employeeId={employeeId}
        preselectedTypeCode={addSheetTypeCode}
        replacingDocument={replacingDoc}
        registryTypes={registryTypes}
        onSaved={handleDocumentSaved}
      />

      {/* 5. Correct Details Modal */}
      <CorrectDetailsModal
        isOpen={isCorrectModalOpen}
        onClose={() => setIsCorrectModalOpen(false)}
        document={selectedForCorrect}
        employeeId={employeeId}
        onSaved={(updated) => {
          handleDocumentSaved(updated);
        }}
      />

      {/* 6. Remove Document Modal */}
      <RemoveDocumentModal
        isOpen={isRemoveModalOpen}
        onClose={() => setIsRemoveModalOpen(false)}
        document={selectedForRemove}
        employeeId={employeeId}
        onRemoved={handleDocumentRemoved}
      />

      {/* 7. Versions Drawer */}
      <VersionsDrawer
        isOpen={isVersionsDrawerOpen}
        onClose={() => setIsVersionsDrawerOpen(false)}
        document={selectedForVersions}
        employeeId={employeeId}
        onViewVersion={handleViewVersion}
      />

      {/* 8. View Document Modal */}
      <ViewDocumentModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        document={selectedForView}
        version={viewVersionItem}
        employeeId={employeeId}
      />
    </div>
  );
};

