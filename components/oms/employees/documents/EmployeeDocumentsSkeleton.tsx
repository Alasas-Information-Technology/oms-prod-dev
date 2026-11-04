"use client";

import React from "react";

/**
 * Loading skeleton matching final component heights to prevent CLS.
 * Conforming to Spec Section 8.5.
 */
export const EmployeeDocumentsSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-6 animate-pulse" aria-label="Loading documents">
      {/* Banner Skeleton */}
      <div className="h-16 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60" />

      {/* Required Cards Skeleton (2 cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="h-[280px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-5 space-y-4">
          <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
        <div className="h-[280px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-5 space-y-4">
          <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      </div>

      {/* Other Documents List Skeleton */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-6 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-9 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
        <div className="space-y-3 pt-2">
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      </div>
    </div>
  );
};

