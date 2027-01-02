"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from "@/components/ui/table";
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
      className={`rounded-2xl border border-border bg-card p-5 space-y-4 overflow-hidden ${className}`}
      data-testid="other-documents-section"
    >
      {/* Header and Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Other Documents
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Employment visas, labour cards, insurance, contracts, and certifications.
            </p>
          </div>
          {canManage && (
            <Button variant="ghost" size="sm"
              type="button"
              onClick={onAddDocument}
              className="h-9 px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-secondary-dark rounded-xl shadow-xs transition-all flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add document</span>
            </Button>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Person & Status Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Person Selector */}
            {familyMembers.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter by person"
                className="flex p-0.5 bg-muted rounded-lg"
              >
                <Button variant="ghost" size="sm"
                  type="button"
                  role="tab"
                  aria-selected={selectedPerson === "EMPLOYEE"}
                  onClick={() => setSelectedPerson("EMPLOYEE")}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    selectedPerson === "EMPLOYEE"
                      ? "bg-card text-foreground shadow-2xs dark:text-white"
                      : "text-muted-foreground hover:text-foreground dark:hover:text-white"
                  }`}
                >
                  Employee
                </Button>
                {familyMembers.map((fm) => (
                  <Button variant="ghost" size="sm"
                    key={fm.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedPerson === fm.key}
                    onClick={() => setSelectedPerson(fm.key)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      selectedPerson === fm.key
                        ? "bg-card text-foreground shadow-2xs dark:text-white"
                        : "text-muted-foreground hover:text-foreground dark:hover:text-white"
                    }`}
                  >
                    {fm.name}
                  </Button>
                ))}
              </div>
            )}

            {/* Status Filter */}
            <div
              role="tablist"
              aria-label="Filter by status"
              className="inline-flex p-0.5 bg-muted/60 border border-border/60 rounded-lg"
            >
              <Button variant="ghost" size="sm"
                type="button"
                role="tab"
                aria-selected={statusFilter === "ALL"}
                onClick={() => setStatusFilter("ALL")}
                className={`h-7 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "ALL"
                    ? "bg-card text-foreground shadow-2xs dark:text-white"
                    : "text-muted-foreground hover:text-foreground dark:hover:text-white"
                }`}
              >
                All
              </Button>
              <Button variant="ghost" size="sm"
                type="button"
                role="tab"
                aria-selected={statusFilter === "EXPIRING"}
                onClick={() => setStatusFilter("EXPIRING")}
                className={`h-7 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "EXPIRING"
                    ? "bg-card text-foreground shadow-2xs dark:text-white"
                    : "text-muted-foreground hover:text-foreground dark:hover:text-white"
                }`}
              >
                Expiring
              </Button>
              <Button variant="ghost" size="sm"
                type="button"
                role="tab"
                aria-selected={statusFilter === "EXPIRED"}
                onClick={() => setStatusFilter("EXPIRED")}
                className={`h-7 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                  statusFilter === "EXPIRED"
                    ? "bg-card text-foreground shadow-2xs dark:text-white"
                    : "text-muted-foreground hover:text-foreground dark:hover:text-white"
                }`}
              >
                Expired
              </Button>
            </div>
          </div>

          {/* Right: Search box */}
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 ps-9 pe-3 py-1.5 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Documents List Table / Rows */}
      {filteredDocs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
          <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
            <FileText className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No other documents found
          </p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
            {searchQuery || statusFilter !== "ALL"
              ? "Try adjusting your search or status filter."
              : "Optional documents like visa, driving license, or labour card will appear here."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden">
          <Table scrollLabel="Other documents" className="w-full text-start border-collapse text-xs">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/60 text-muted-foreground font-semibold uppercase tracking-wider text-[11px]">
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-5 text-start">Document Type</TableHead>
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-4 text-start">Document Number</TableHead>
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-4 text-start">Valid from → Expiry</TableHead>
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-4 text-start">Status</TableHead>
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-4 text-start">Version</TableHead>
                <TableHead className="normal-case tracking-normal whitespace-normal py-3 px-5 text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDocs.map((doc) => {
                const isSensitiveLocked =
                  doc.sensitive && !canViewSensitive;

                return (
                  <TableRow
                    key={doc.slotId || doc.documentId || doc.typeCode}
                    className={`hover:bg-muted/50 dark:hover:bg-slate-800/30 transition-colors ${
                      isSensitiveLocked ? "bg-muted/20 opacity-80" : ""
                    }`}
                  >
                    {/* Document Type */}
                    <TableCell className="whitespace-normal py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                            isSensitiveLocked
                              ? "bg-muted text-muted-foreground"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {isSensitiveLocked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div>
                          <span className="font-semibold text-foreground block">
                            {doc.displayName || doc.typeCode}
                          </span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                            {doc.category || "General"}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Document Number */}
                    <TableCell className="whitespace-normal py-3.5 px-4 font-mono font-medium text-foreground">
                      {isSensitiveLocked ? (
                        <span className="text-muted-foreground flex items-center gap-1.5 font-sans italic text-[11px]">
                          <Lock className="w-3 h-3" />
                          <span>Restricted</span>
                        </span>
                      ) : (
                        maskDocumentNumber(doc.documentNumberMasked)
                      )}
                    </TableCell>

                    {/* Valid From → Expiry */}
                    <TableCell className="whitespace-normal py-3.5 px-4 text-foreground">
                      {isSensitiveLocked ? (
                        <span className="text-muted-foreground">—</span>
                      ) : doc.issueDate || doc.expiryDate ? (
                        <span>
                          {doc.issueDate ? formatDate(doc.issueDate) : "—"}{" "}
                          <span className="text-muted-foreground">→</span>{" "}
                          {doc.expiryDate ? formatDate(doc.expiryDate) : "—"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">No dates set</span>
                      )}
                    </TableCell>

                    {/* Status Chip */}
                    <TableCell className="whitespace-normal py-3.5 px-4">
                      <ExpiryChip
                        state={doc.expiryState}
                        expiryDate={doc.expiryDate}
                        daysRemaining={doc.daysRemaining}
                      />
                    </TableCell>

                    {/* Version */}
                    <TableCell className="whitespace-normal py-3.5 px-4 text-muted-foreground font-medium">
                      v{doc.versionNo || 1}
                      {doc.versionCount && doc.versionCount > 1
                        ? ` of ${doc.versionCount}`
                        : ""}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="whitespace-normal py-3.5 px-5 text-end">
                      {isSensitiveLocked ? (
                        <span
                          className="text-[11px] text-muted-foreground italic"
                          title="Requires sensitive document permission"
                        >
                          Locked
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button variant="ghost" size="sm"
                            type="button"
                            onClick={() => onView(doc)}
                            title="View document"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white rounded-md hover:bg-muted dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {canManage && (
                            <Button variant="ghost" size="sm"
                              type="button"
                              onClick={() => onReplace(doc)}
                              title="Replace document"
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white rounded-md hover:bg-muted dark:hover:bg-slate-800 transition-colors"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </Button>
                          )}

                          <Button variant="ghost" size="sm"
                            type="button"
                            onClick={() => onVersions(doc)}
                            title="Version history"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white rounded-md hover:bg-muted dark:hover:bg-slate-800 transition-colors"
                          >
                            <History className="w-3.5 h-3.5" />
                          </Button>

                          {canManage && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm"
                                  type="button"
                                  aria-label="More actions"
                                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-muted-foreground rounded-md hover:bg-muted dark:hover:bg-slate-800 transition-colors"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </Button>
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
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

