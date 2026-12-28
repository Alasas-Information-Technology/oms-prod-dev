"use client";

import React, { useState, useMemo } from "react";
import { FileText, Plus, Eye, RefreshCw, History, MoreVertical, Edit2, Trash2, Lock, Search } from "lucide-react";
import type {
  EmployeeDocumentItem,
  DocumentType,
} from "@/lib/employee-documents/types";
import { ExpiryChip } from "./shared/ExpiryChip";
import { maskDocumentNumber } from "./RequiredDocumentCards";
import { formatDate } from "@/lib/datetime";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface OtherDocumentsListProps {
  documents: EmployeeDocumentItem[];
  registryTypes?: DocumentType[];
  familyMembers?: Array<{ key: string; name: string }>;
  canManage?: boolean;
  canViewSensitive?: boolean;
  onAddDocument: () => void;
  onView: (document: EmployeeDocumentItem) => void;
  onReplace: (document: EmployeeDocumentItem) => void;
  onVersions: (document: EmployeeDocumentItem) => void;
  onCorrectDetails: (document: EmployeeDocumentItem) => void;
  onRemove: (document: EmployeeDocumentItem) => void;
  className?: string;
}

/**
 * Other documents list:
 * Non-mandatory documents with person & status filters, actions, and sensitive locked rows.
 * Conforming to Spec Section 8.1.
 */
export const OtherDocumentsList: React.FC<OtherDocumentsListProps> = ({
  documents,
  registryTypes = [],
  familyMembers = [],
  canManage = true,
  canViewSensitive = true,
  onAddDocument,
  onView,
  onReplace,
  onVersions,
  onCorrectDetails,
  onRemove,
  className = "",
}) => {
  // Filters state
  const [selectedPerson, setSelectedPerson] = useState<string>("EMPLOYEE");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "EXPIRING" | "EXPIRED">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Filter out the two primary mandatory documents (EID/NID and Passport for Employee)
  // which are already displayed in the top Required Cards
  const otherDocs = useMemo(() => {
    return documents.filter((doc) => {
      const code = doc.typeCode.toUpperCase();
      const isEmployee = !doc.subject || doc.subject.kind === "EMPLOYEE";
      // Skip the 2 mandatory employee documents from this list
      if (
        isEmployee &&
        (code === "EMIRATES_ID" || code === "NATIONAL_ID" || code === "PASSPORT")
      ) {
        return false;
      }
      return true;
    });
  }, [documents]);

  // Apply person filter, status filter, and search
  const filteredDocs = useMemo(() => {
    return otherDocs.filter((doc) => {
      // 1. Person filter
      if (selectedPerson === "EMPLOYEE") {
        if (doc.subject && doc.subject.kind === "FAMILY") return false;
      } else {
        if (!doc.subject || doc.subject.kind !== "FAMILY") return false;
        if (doc.subject.familyItemKey !== selectedPerson) return false;
      }

      // 2. Status filter
      if (statusFilter === "EXPIRING" && doc.expiryState !== "EXPIRING") {
        return false;
      }
      if (statusFilter === "EXPIRED" && doc.expiryState !== "EXPIRED") {
        return false;
      }

      // 3. Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesType = doc.displayName?.toLowerCase().includes(query);
        const matchesCategory = doc.category?.toLowerCase().includes(query);
        const matchesNum = doc.documentNumberMasked
          ?.toLowerCase()
          .includes(query);
        if (!matchesType && !matchesCategory && !matchesNum) {
          return false;
        }
      }

      return true;
    });
  }, [otherDocs, selectedPerson, statusFilter, searchQuery]);

  return (
    <div
      className={`rounded-2xl border border-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden ${className}`}
      data-testid="other-documents-section"
    >
      {/* Header and Controls */}
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Other Documents
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Employment visas, labour cards, insurance, contracts, and certifications.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={onAddDocument}
              className="min-h-10 px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-all flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add document</span>
            </button>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {/* Left: Person & Status Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Person Selector */}
            {familyMembers.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter by person"
                className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedPerson === "EMPLOYEE"}
                  onClick={() => setSelectedPerson("EMPLOYEE")}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    selectedPerson === "EMPLOYEE"
                      ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  Employee
                </button>
                {familyMembers.map((fm) => (
                  <button
                    key={fm.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedPerson === fm.key}
                    onClick={() => setSelectedPerson(fm.key)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      selectedPerson === fm.key
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {fm.name}
                  </button>
                ))}
              </div>
            )}

            {/* Status Filter */}
            <div
              role="tablist"
              aria-label="Filter by status"
              className="flex p-0.5 gap-0.5 bg-background/40 border border-border dark:bg-slate-800 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === "ALL"}
                onClick={() => setStatusFilter("ALL")}
                className={`min-h-[30px] border-[0.5px] border-border px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "ALL"
                    ? "bg-accent/20 text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                All
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === "EXPIRING"}
                onClick={() => setStatusFilter("EXPIRING")}
                className={`min-h-[30px] border-[0.5px] border-border px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "EXPIRING"
                    ? "bg-accent/20 text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Expiring
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === "EXPIRED"}
                onClick={() => setStatusFilter("EXPIRED")}
                className={`min-h-[30px] border-[0.5px] border-border px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "EXPIRED"
                    ? "bg-accent/20 text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Expired
              </button>
            </div>
          </div>

          {/* Right: Search box */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-9 pe-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[36px]"
            />
          </div>
        </div>
      </div>

      {/* Documents List Table / Rows */}
      {filteredDocs.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No other documents found
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== "ALL"
              ? "Try adjusting your search or status filter."
              : "Optional documents like visa, driving license, or labour card will appear here."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-5 text-start">Document Type</th>
                <th className="py-3 px-4 text-start">Document Number</th>
                <th className="py-3 px-4 text-start">Valid from → Expiry</th>
                <th className="py-3 px-4 text-start">Status</th>
                <th className="py-3 px-4 text-start">Version</th>
                <th className="py-3 px-5 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDocs.map((doc) => {
                const isSensitiveLocked =
                  doc.sensitive && !canViewSensitive;

                return (
                  <tr
                    key={doc.slotId || doc.documentId || doc.typeCode}
                    className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors ${
                      isSensitiveLocked ? "bg-slate-50/20 opacity-80" : ""
                    }`}
                  >
                    {/* Document Type */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                            isSensitiveLocked
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-400"
                              : "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
                          }`}
                        >
                          {isSensitiveLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                            {doc.displayName || doc.typeCode}
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                            {doc.category || "General"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Document Number */}
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                      {isSensitiveLocked ? (
                        <span className="text-slate-400 flex items-center gap-1.5 font-sans italic text-[11px]">
                          <Lock className="w-3 h-3" />
                          <span>Restricted</span>
                        </span>
                      ) : (
                        maskDocumentNumber(doc.documentNumberMasked)
                      )}
                    </td>

                    {/* Valid From → Expiry */}
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {isSensitiveLocked ? (
                        <span className="text-slate-400">—</span>
                      ) : doc.issueDate || doc.expiryDate ? (
                        <span>
                          {doc.issueDate ? formatDate(doc.issueDate) : "—"}{" "}
                          <span className="text-slate-400">→</span>{" "}
                          {doc.expiryDate ? formatDate(doc.expiryDate) : "—"}
                        </span>
                      ) : (
                        <span className="text-slate-400">No dates set</span>
                      )}
                    </td>

                    {/* Status Chip */}
                    <td className="py-3.5 px-4">
                      <ExpiryChip
                        state={doc.expiryState}
                        expiryDate={doc.expiryDate}
                        daysRemaining={doc.daysRemaining}
                      />
                    </td>

                    {/* Version */}
                    <td className="py-3.5 px-4 text-slate-500 font-medium">
                      v{doc.versionNo || 1}
                      {doc.versionCount && doc.versionCount > 1
                        ? ` of ${doc.versionCount}`
                        : ""}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-5 text-end">
                      {isSensitiveLocked ? (
                        <span
                          className="text-[11px] text-slate-400 italic"
                          title="Requires sensitive document permission"
                        >
                          Locked
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onView(doc)}
                            title="View document"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canManage && (
                            <button
                              type="button"
                              onClick={() => onReplace(doc)}
                              title="Replace document"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onVersions(doc)}
                            title="Version history"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          {canManage && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="More actions"
                                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => onCorrectDetails(doc)}
                                  className="gap-2 text-xs"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                  <span>Correct details</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => onRemove(doc)}
                                  className="gap-2 text-xs text-rose-600 dark:text-rose-400 focus:text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove document</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

