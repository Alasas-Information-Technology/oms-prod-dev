
"use client";

import {
  type ReactNode,
} from "react";

import {
  EssPortalNavigation,
} from "./EssPortalNavigation";

import {
  useAppContext,
} from "./AppContextProvider";

// =====================================================
// EMPLOYEE SELF-SERVICE PAGE LAYOUT
// =====================================================

export function EssLayout({
  children,
}: {
  children: ReactNode;
}) {
  const {
    status,
    employee,
    data,
  } = useAppContext();

  const displayName =
    employee?.displayName ||
    data?.user.displayName ||
    data?.user.username ||
    "Employee";

  const linked =
    status === "ready" &&
    Boolean(employee?.employeeId);

  return (
    <div className="min-h-full bg-slate-50">
      {/* ===========================================
          PAGE HEADING
          =========================================== */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700">
            DIEZ OMS · Employee Portal
          </p>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                My Space
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Your personal workspace for employee
                information and self-service.
              </p>
            </div>

            {linked && (
              <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm">
                <span className="text-slate-600">
                  Welcome,{" "}
                </span>

                <span className="font-bold text-blue-800">
                  {displayName}
                </span>

                <span aria-hidden="true">
                  {" "}👋
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===========================================
          NAVIGATION + CURRENT PAGE
          =========================================== */}
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-start lg:gap-6 lg:px-8 lg:py-7">
        <EssPortalNavigation />

        <section
          aria-label="Employee portal content"
          className="min-w-0 flex-1 space-y-6"
        >
          {children}
        </section>
      </div>
    </div>
  );
}
