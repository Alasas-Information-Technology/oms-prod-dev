
"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import Image from "next/image";
import Link from "next/link";

import {
  usePathname,
} from "next/navigation";

import {
  AlertCircle,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";

import {
  LayoutGroup,
} from "motion/react";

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
  type EssNavigationItem,
} from "./EssNavigationContext";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

function LegacyOmsShell({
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

function canOpenEmployeeRoute(
  pathname: string,
  items: EssNavigationItem[],
  permissions: string[],
): boolean {
  if (pathname === "/app") {
    return true;
  }

  const allowed =
    new Set(permissions);

  if (pathname === "/app/me") {
    return allowed.has(
      "SELF_PROFILE_VIEW",
    );
  }

  // Only routes explicitly returned by
  // the backend menu are accessible
  // through the employee-only shell.
  const item = items.find(
    (entry) =>
      entry.href !== "/app/me" &&
      (
        pathname === entry.href ||
        pathname.startsWith(
          `${entry.href}/`,
        )
      ),
  );

  if (!item) {
    return false;
  }

  const required: Partial<
    Record<
      EssNavigationItem["code"],
      string
    >
  > = {
    ESS_PROFILE:
      "SELF_PROFILE_VIEW",
    ESS_TEAM:
      "SELF_ORG_VIEW",
    ESS_SECURITY:
      "SELF_SECURITY_MANAGE",
    ESS_APPROVALS:
      "APPROVAL_VIEW_OWN",
  };

  const permission =
    required[item.code];

  return !permission ||
    allowed.has(permission);
}

function AccessMessage({
  title,
  description,
  retry,
  login,
}: {
  title: string;
  description: string;
  retry?: () => void;
  login?: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-sm">
        <ShieldAlert className="mx-auto size-9 text-amber-600" />

        <h1 className="mt-4 text-lg font-bold text-foreground">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {description}
        </p>

        {retry && (
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        )}

        {login && (
          <Link
            href={
              `/login?next=` +
              encodeURIComponent(
                pathname || "/app",
              )
            }
            className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
}

function EmployeePortalShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname =
    usePathname();

  const {
    logout,
  } = useAuth();

  const {
    data,
    permissions,
  } = useAppContext();

  const {
    items,
  } = useEssNavigation();

  const [
    mobileMenuOpen,
    setMobileMenuOpen,
  ] = useState(false);

  const [
    signingOut,
    setSigningOut,
  ] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const name =
    data?.employee?.displayName ||
    data?.user.displayName ||
    data?.user.username ||
    "Employee";

  const hasEmployeeLink =
    data?.employee !== null &&
    data?.employee !== undefined;

  const permitted =
    canOpenEmployeeRoute(
      pathname,
      items,
      permissions,
    );

  async function handleLogout() {
    if (signingOut) {
      return;
    }

    setSigningOut(true);

    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  if (!hasEmployeeLink) {
    return (
      <AccessMessage
        title="Employee account not linked"
        description="Your signed-in account is not linked to an active employee record. Please contact HR."
      />
    );
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background">
      <header className="z-30 flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label={
              mobileMenuOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={
              mobileMenuOpen
            }
            aria-controls="employee-mobile-nav"
            onClick={() =>
              setMobileMenuOpen(
                (open) => !open,
              )
            }
            className="inline-flex size-11 items-center justify-center rounded-lg border border-border text-foreground lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>

          <Link
            href="/app/me"
            className="flex min-w-0 items-center gap-3"
          >
            <Image
              src="/logos/logo.png"
              alt="DIEZ"
              width={40}
              height={40}
              className="size-9 object-contain"
              priority
            />

            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-wide text-foreground">
                RASIKH
              </p>

              <p className="hidden text-xs text-muted-foreground sm:block">
                Employee Self-Service
              </p>
            </div>
          </Link>
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 text-end">
            <p className="max-w-36 truncate text-xs font-semibold text-foreground sm:max-w-56 sm:text-sm">
              {name}
            </p>

            <p className="text-[11px] text-muted-foreground">
              Employee
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            disabled={signingOut}
            title="Sign out"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <LogOut className="size-4" />

            <span className="hidden sm:inline">
              {signingOut
                ? "Signing out..."
                : "Sign Out"}
            </span>
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          id="employee-mobile-nav"
          className="z-20 shrink-0 border-b border-border bg-card px-4 py-3 lg:hidden"
        >
          <nav
            aria-label="Employee mobile navigation"
            className="grid max-h-[55vh] gap-1 overflow-y-auto"
          >
            {items.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">
                Navigation has not been configured yet.
              </p>
            ) : (
              items.map(
                (item) => {
                  const active =
                    pathname === item.href ||
                    (
                      item.href !== "/app/me" &&
                      pathname.startsWith(
                        `${item.href}/`,
                      )
                    );

                  return (
                    <Link
                      key={item.code}
                      href={item.href}
                      aria-current={
                        active
                          ? "page"
                          : undefined
                      }
                      className={
                        active
                          ? "flex min-h-11 items-center justify-between gap-3 rounded-lg bg-primary/10 px-3 text-sm font-semibold text-primary"
                          : "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted"
                      }
                    >
                      <span>
                        {item.label}
                      </span>

                      {item.workingOnIt && (
                        <span className="text-[10px] font-medium text-amber-700">
                          Working on it
                        </span>
                      )}
                    </Link>
                  );
                },
              )
            )}
          </nav>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto focus:outline-none"
      >
        {permitted ? (
          children
        ) : (
          <div
            role="alert"
            className="mx-auto max-w-xl p-5 sm:p-8"
          >
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <AlertCircle className="mx-auto size-9 text-amber-600" />

              <h2 className="mt-4 text-lg font-bold">
                You don't have access to this page
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                This page is not available
                in your employee portal.
              </p>

              <Link
                href="/app/me"
                className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                Return to My Space
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function AppShellSwitcher({
  children,
}: {
  children: ReactNode;
}) {
  const {
    status,
    data,
    error,
    reload,
  } = useAppContext();

  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading application"
        className="flex h-screen w-full overflow-hidden bg-background"
      >
        <div className="hidden w-60 shrink-0 animate-pulse bg-muted lg:block" />

        <div className="flex min-w-0 flex-1 flex-col gap-5 p-5">
          <div className="h-12 animate-pulse rounded-lg bg-muted" />
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
          <div className="h-48 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <AccessMessage
        title="Sign in required"
        description="Please sign in to continue to DIEZ OMS."
        login
      />
    );
  }

  if (status === "error" || !data) {
    return (
      <AccessMessage
        title="Unable to verify application access"
        description={
          error ||
          "Your account permissions could not be loaded."
        }
        retry={reload}
      />
    );
  }

  if (data.roles.length === 0) {
    return (
      <AccessMessage
        title="No role assigned"
        description="Your account has no active application role. Contact your administrator."
      />
    );
  }

  if (
    isEmployeeOnly(
      data.roles,
    )
  ) {
    return (
      <EmployeePortalShell>
        {children}
      </EmployeePortalShell>
    );
  }

  // All existing operational users continue
  // using the original OMS shell.
  return (
    <LegacyOmsShell>
      {children}
    </LegacyOmsShell>
  );
}
