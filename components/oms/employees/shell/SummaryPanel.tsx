"use client";

import React from "react";
import {
  User,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Info,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { EmployeeFormData } from "@/lib/employees/form/types";
import type {
  RequiredProgressResult,
  CompletenessResult,
} from "@/lib/employees/form/progress-engine";

export interface SummaryPanelProps {
  data: EmployeeFormData;
  requiredProgress: RequiredProgressResult;
  completenessResult: CompletenessResult;
  onJumpToField: (stepId: number, sectionId: string, fieldKey: string) => void;
  className?: string;
}

export function SummaryPanel({
  data,
  requiredProgress,
  completenessResult,
  onJumpToField,
  className = "",
}: SummaryPanelProps) {
  const { employee } = data;

  // Extract display values
  const displayName = employee.fullName?.trim() || "New Employee";
  const displayEmpId = employee.employeeId?.trim() || "Unassigned EMP#";
  const displayPosition = employee.position?.trim() || "Designation not set";
  const displayDept =
    employee.businessUnit?.trim() ||
    employee.department?.trim() ||
    "Organisation unit not set";

  // Initials for avatar
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "EMP";

  const isReadyToCreate = requiredProgress.missingList.length === 0;

  return (
    <aside
      aria-label="Onboarding Summary Panel"
      className={`w-[320px] shrink-0 sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto space-y-4 pb-8 ${className}`}
    >
      {/* 1. Identity Preview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs relative overflow-hidden">
        {/* Subtle top gradient banner */}
        <div className="h-12 -mx-4 -mt-4 bg-gradient-to-r from-[#cedfff] via-[#e8efff] to-[#f5f8ff] border-b border-blue-100/60" />

        <div className="flex items-start gap-3 -mt-6">
          <div className="h-12 w-12 rounded-xl bg-[#252d55] text-white flex items-center justify-center font-bold text-sm shadow-md border-2 border-white shrink-0">
            {initials}
          </div>
          <div className="pt-6 min-w-0 flex-1">
            <h3 className="text-sm font-bold text-[#252d55] truncate" title={displayName}>
              {displayName}
            </h3>
            <p className="font-mono text-xs text-slate-500 font-medium">
              {displayEmpId}
            </p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-slate-600">Position</span>
            <span className="font-semibold text-slate-800 truncate max-w-[170px]" title={displayPosition}>
              {displayPosition}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-slate-600">Unit</span>
            <span className="font-semibold text-slate-800 truncate max-w-[170px]" title={displayDept}>
              {displayDept}
            </span>
          </div>
        </div>
      </div>

      {/* 2. "Ready to Create" Meter */}
      <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-blue-700" />
            <span className="text-xs font-bold text-[#252d55] uppercase tracking-wide">
              Ready to Create
            </span>
          </div>
          <span className="text-xs font-bold text-blue-800 font-mono">
            {requiredProgress.completedRequired} of {requiredProgress.totalRequired}
          </span>
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={requiredProgress.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Ready to create progress"
          className="h-2 w-full rounded-full bg-blue-100 overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isReadyToCreate ? "bg-emerald-500" : "bg-blue-600"
            }`}
            style={{ width: `${requiredProgress.percentage}%` }}
          />
        </div>

        <p className="text-[11px] text-slate-600 leading-snug">
          {isReadyToCreate
            ? "All mandatory fields are satisfied. You can create this employee now."
            : `${requiredProgress.missingList.length} mandatory item${
                requiredProgress.missingList.length > 1 ? "s" : ""
              } still needed before creation.`}
        </p>
      </div>

      {/* 3. "Still Needed" List with Jump Links */}
      {requiredProgress.missingList.length > 0 ? (
        <div className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <h4 className="text-xs font-bold uppercase tracking-wide">
                Still Needed
              </h4>
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 font-mono">
              {requiredProgress.missingList.length}
            </span>
          </div>

          <p className="text-[11px] text-amber-800/80 leading-snug">
            Click any missing item to jump directly to its section:
          </p>

          <ul className="space-y-1.5" aria-label="Still needed items list">
            {requiredProgress.missingList.map((item) => (
              <li key={`${item.sectionId}-${item.fieldKey}`}>
                <button
                  type="button"
                  onClick={() =>
                    onJumpToField(item.stepId, item.sectionId, item.fieldKey)
                  }
                  className="w-full text-left p-2 rounded-xl bg-white border border-amber-200/70 hover:border-amber-400 hover:bg-amber-50/70 transition-all flex items-center justify-between text-xs group shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="text-amber-500 font-bold shrink-0">!</span>
                    <span className="font-medium text-slate-800 truncate group-hover:text-slate-900">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-700 shrink-0 group-hover:translate-x-0.5 transition-transform flex items-center">
                    Step {item.stepId}
                    <ChevronRight className="h-3 w-3 ml-0.5 inline" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-900">
              Requirements Satisfied
            </h4>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              Ready to submit at any time via the Create button below.
            </p>
          </div>
        </div>
      )}

      {/* 4. Profile Completeness Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <h4 className="text-xs font-bold text-[#252d55]">
              Profile Completeness
            </h4>
          </div>
          <span className="text-xs font-bold text-emerald-700 font-mono">
            {completenessResult.percentage}%
          </span>
        </div>

        {/* Completeness Bar */}
        <div
          role="progressbar"
          aria-valuenow={completenessResult.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completeness progress"
          className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${completenessResult.percentage}%` }}
          />
        </div>

        <p className="text-[11px] text-slate-500 leading-snug">
          {completenessResult.completedCount} of 18 enterprise sections complete.
        </p>
      </div>
    </aside>
  );
}
