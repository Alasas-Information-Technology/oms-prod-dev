"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import type { FormMode } from "@/lib/employees/form/types";

export interface ShellHeaderProps {
  mode: FormMode;
  employeeName?: string;
  employeeNumber?: string;
  draftStatus: "saved" | "saving" | "unsaved" | "error";
  lastSavedTime?: string | null;
  onSaveDraft: () => void;
  onDiscard: () => void;
}

export function ShellHeader({
  mode,
  employeeName,
  employeeNumber,
  draftStatus,
  lastSavedTime,
  onSaveDraft,
  onDiscard,
}: ShellHeaderProps) {
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Derive mode titles
  const pageTitle =
    mode === "create"
      ? "New employee"
      : mode === "edit"
      ? `Edit: ${employeeName || employeeNumber || "Employee"}`
      : `View: ${employeeName || employeeNumber || "Employee"}`;

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Breadcrumbs & Back Link */}
          <div className="flex items-center gap-3">
            <Link
              href="/app/employees"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
              title="Return to Employee Directory"
              aria-label="Back to employee directory"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 text-xs">
              <Link
                href="/app/employees"
                className="font-medium text-slate-500 hover:text-[#344e96] transition-colors"
              >
                Employees
              </Link>
              <span className="text-slate-400 font-semibold select-none">/</span>
              <span className="font-semibold text-[#252d55] truncate max-w-[200px] sm:max-w-[320px]">
                {pageTitle}
              </span>
            </nav>
          </div>

          {/* Right: Draft Status Indicator & Header Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Draft status indicator */}
            {mode === "create" && (
              <div
                className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium shrink-0"
                aria-live="polite"
              >
                {draftStatus === "saving" && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                    <span className="text-blue-700 hidden sm:inline">Saving...</span>
                  </>
                )}
                {draftStatus === "saved" && (
                  <>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-slate-600 hidden sm:inline">
                      Draft saved {lastSavedTime || "just now"}
                    </span>
                    <span className="text-slate-600 sm:hidden">
                      Saved
                    </span>
                  </>
                )}
                {draftStatus === "unsaved" && (
                  <>
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    <span className="text-amber-700 hidden sm:inline">Unsaved changes</span>
                    <span className="text-amber-700 sm:hidden">Unsaved</span>
                  </>
                )}
                {draftStatus === "error" && (
                  <>
                    <AlertCircle className="h-3 w-3 text-rose-500" />
                    <span className="text-rose-600">Error</span>
                  </>
                )}
              </div>
            )}

            {/* Discard draft button */}
            {mode === "create" && (
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(true)}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Discard</span>
              </button>
            )}

            {/* Save draft manual button */}
            {mode !== "view" && (
              <button
                type="button"
                onClick={onSaveDraft}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-[#252d55] shadow-xs hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
                title="Save draft (Cmd+S / Ctrl+S)"
              >
                <Save className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Save draft</span>
                <span className="sm:hidden">Save</span>
                <kbd className="hidden md:inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
                  ⌘S
                </kbd>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Discard Confirmation Modal */}
      {showDiscardConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="discard-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 id="discard-title" className="text-base font-bold text-slate-900">
                Discard Onboarding Draft?
              </h3>
            </div>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              Are you sure you want to discard this draft? All entered fields, dependants,
              and settings will be cleared and cannot be recovered.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDiscardConfirm(false);
                  onDiscard();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-400"
              >
                Yes, Discard Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
