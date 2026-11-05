
"use client";

import {
  type ReactNode,
} from "react";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup } from "motion/react";
import {
  LogOut,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import {
  InternalSidebar,
} from "@/components/ui/layouts/InternalSidebar";

import {
  InternalHeader,
} from "@/components/ui/layouts/InternalHeader";

import {
  PageBarProvider,
} from "@/components/ui/layouts/page-bar-context";

import {
  SidebarProvider,
} from "@/components/ui/sidebar";

import {
  AppSurfaceInset,
} from "@/components/ui/layouts/AppSurfaceInset";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppContext,
} from "./AppContextProvider";

import {
  useEssNavigation,
} from "./EssNavigationContext";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

// =====================================================
// EXISTING OMS ADMIN SHELL - UNCHANGED STRUCTURE
// =====================================================

function OriginalOmsShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "240px",
          "--sidebar-width-icon": "56px",
        } as React.CSSProperties
      }
    >
      <PageBarProvider>
        <LayoutGroup id="main-layout">
          <div className="flex h-screen w-full flex-col overflow-hidden print:h-auto print:overflow-visible">
            <div className="flex min-h-0 w-full flex-1 overflow-hidden print:overflow-visible">
              <InternalSidebar />

              <AppSurfaceInset>
                <InternalHeader />

                <div
                  id="main-content"
                  tabIndex={-1}
                  className="min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto bg-background focus:outline-none print:overflow-visible"
                >
                  {children}
                </div>
              </AppSurfaceInset>
            </div>
          </div>
        </LayoutGroup>
      </PageBarProvider>
    </SidebarProvider>
  );
}

// =====================================================
// EMPLOYEE ACCESS MESSAGE
// =====================================================

function EmployeeAccessMessage({
  title,
  description,
  retry,
}: {
  title: string;
  description: string;
  retry?: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto size-9 text-amber-600" />

        <h1 className="mt-4 text-lg font-bold text-slate-900">
          {title}
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          {description}
        </p>

        {retry && (
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        )}

        <Link
          href="/employee/login"
          className="mt-4 block text-sm font-medium text-blue-700"
        >
          Employee Login
        </Link>
      </div>
    </main>
  );
}

// =====================================================
// EMPLOYEE-ONLY SHELL
// =====================================================

function EmployeePortalShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const { logout } = useAuth();

  const app = useAppContext();

  const { items } = useEssNavigation();

  if (app.status === "loading") {
    return (
      <main
        role="status"
        className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500"
      >
        Loading Employee Self-Service...
      </main>
    );
  }

  if (app.status !== "ready" || !app.data) {
    return (
      <EmployeeAccessMessage
        title="Unable to verify employee access"
        description={
          app.error ||
          "Your employee access could not be verified."
        }
        retry={app.reload}
      />
    );
  }

  if (!isEmployeeOnly(app.roles)) {
    return (
      <EmployeeAccessMessage
        title="Separate Employee account required"
        description="Please sign in using an Employee account, not your OMS Administration account."
      />
    );
  }

  if (!app.employee?.employeeId) {
    return (
      <EmployeeAccessMessage
        title="Employee account not linked"
        description="Your account is not linked to an employee record. Contact HR to complete the account setup."
      />
    );
  }

  const isEmployeeRoute =
    pathname === "/app/me" ||
    items.some(
      (item) =>
        pathname === item.href ||
        (
          item.href !== "/app/me" &&
          pathname.startsWith(`${item.href}/`)
        ),
    );

  const name =
    app.employee.displayName ||
    app.data.user.displayName ||
    app.data.user.username ||
    "Employee";

  async function handleLogout() {
    await logout();
    window.location.href = "/employee/login";
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50">
      <header className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
        <Link
          href="/app/me"
          className="flex min-w-0 items-center gap-3"
        >
          <Image
            src="/logos/logo.png"
            width={40}
            height={40}
            alt="DIEZ"
            className="size-10 object-contain"
            priority
          />

          <div>
            <p className="text-sm font-extrabold text-slate-900">
              RASIKH
            </p>

            <p className="text-xs text-slate-500">
              Employee Self-Service
            </p>
          </div>
        </Link>

        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 text-right">
            <p className="max-w-36 truncate text-sm font-bold text-slate-900 sm:max-w-56">
              {name}
            </p>

            <p className="text-xs text-slate-500">
              Employee
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="size-4" />

            <span className="hidden sm:inline">
              Sign Out
            </span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden focus:outline-none"
      >
        {isEmployeeRoute ? (
          children
        ) : (
          <EmployeeAccessMessage
            title="Page not available"
            description="This page is outside your Employee Self-Service access."
          />
        )}
      </main>
    </div>
  );
}

// =====================================================
// LOGIN TYPE / ROLE SELECTION
// =====================================================

export function AppShellSwitcher({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const {
    user,
    isLoading,
  } = useAuth();

  const app = useAppContext();

  if (isLoading) {
    return (
      <div
        role="status"
        className="flex h-screen items-center justify-center bg-background text-sm text-muted-foreground"
      >
        Loading OMS...
      </div>
    );
  }

  if (!user) {
    return (
      <EmployeeAccessMessage
        title="Sign in required"
        description="Sign in to access your portal."
      />
    );
  }

  const sessionRoles =
    user.roles ?? [];

  // Super Admin ALWAYS stays in the original OMS.
  // Employee context must never control Admin access.
  const isAdministrator =
    user.isSuperAdmin === true ||
    user.username?.toLowerCase() === "admin" ||
    sessionRoles.some(
      (role) =>
        ["SUPER_ADMIN", "SUPERADMIN", "SYSTEM_ADMIN"]
          .includes(role.toUpperCase()),
    );

  if (isAdministrator) {
    return (
      <OriginalOmsShell>
        {children}
      </OriginalOmsShell>
    );
  }

  // For standard OMS users, retain their old shell.
  // For accounts with only EMPLOYEE role, use ESS.
  const effectiveRoles =
    sessionRoles.length > 0
      ? sessionRoles
      : app.status === "ready"
        ? app.roles
        : [];

  if (isEmployeeOnly(effectiveRoles)) {
    return (
      <EmployeePortalShell>
        {children}
      </EmployeePortalShell>
    );
  }

  // When opening a My Space route with an
  // unknown role, wait for authoritative context.
  if (
    sessionRoles.length === 0 &&
    pathname.startsWith("/app/me") &&
    app.status === "loading"
  ) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center text-sm text-slate-500"
      >
        Checking Employee Self-Service access...
      </div>
    );
  }

  // Every existing operational OMS user
  // retains their original Admin/HR/Manager shell.
  return (
    <OriginalOmsShell>
      {children}
    </OriginalOmsShell>
  );
}
