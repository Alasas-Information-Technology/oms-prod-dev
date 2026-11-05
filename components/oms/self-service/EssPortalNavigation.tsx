
"use client";

import {
  useEffect,
  useState,
  type ComponentType,
} from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Home,
  Menu,
  RefreshCw,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

import {
  getInboxCounts,
} from "@/lib/approval";

import {
  useEssNavigation,
  type EssMenuCode,
  type EssNavigationItem,
} from "./EssNavigationContext";

// =====================================================
// TYPES
// =====================================================

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean;
}>;

interface NavEntriesProps {
  items: EssNavigationItem[];
  pathname: string;
  approvalCount: number | null;
  onNavigate?: () => void;
}

// =====================================================
// FINITE ICON REGISTRY
// =====================================================

// Never render arbitrary icon names from the API.
// Only supported Employee menu codes are mapped.

const ICONS: Record<
  EssMenuCode,
  IconComponent
> = {
  ESS_HOME: Home,
  ESS_PROFILE: UserRound,
  ESS_DOCUMENTS: FileText,
  ESS_LEAVE: CalendarDays,
  ESS_APPROVALS: ClipboardCheck,
  ESS_TEAM: UsersRound,
  ESS_SECURITY: ShieldCheck,
};

// =====================================================
// ACTIVE ROUTE
// =====================================================

function isActiveRoute(
  pathname: string,
  href: string,
): boolean {
  if (href === "/app/me") {
    return pathname === href;
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}

// =====================================================
// INDIVIDUAL NAVIGATION ENTRIES
// =====================================================

function NavEntries({
  items,
  pathname,
  approvalCount,
  onNavigate,
}: NavEntriesProps) {
  return (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = ICONS[item.code];

        const active = isActiveRoute(
          pathname,
          item.href,
        );

        const badge =
          item.code === "ESS_APPROVALS"
            ? approvalCount
            : null;

        // Modules not yet available are shown
        // as disabled, never as working links.
        if (item.workingOnIt) {
          return (
            <div
              key={item.code}
              aria-disabled="true"
              title={`${item.label} is being developed`}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400"
            >
              <Icon
                aria-hidden
                className="size-4 shrink-0"
              />

              <span className="min-w-0 flex-1 truncate">
                {item.label}
              </span>

              <span className="shrink-0 rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                Working on it
              </span>
            </div>
          );
        }

        return (
          <Link
            key={item.code}
            href={item.href}
            aria-current={
              active ? "page" : undefined
            }
            onClick={onNavigate}
            className={
              active
                ? "flex min-h-11 items-center gap-3 rounded-lg bg-blue-50 px-3 py-2.5 text-sm font-bold text-blue-700 transition-colors"
                : "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            }
          >
            <Icon
              aria-hidden
              className="size-4 shrink-0"
            />

            <span className="min-w-0 flex-1 truncate">
              {item.label}
            </span>

            {badge !== null && badge > 0 && (
              <span
                aria-label={`${badge} pending approvals`}
                className="inline-flex min-w-6 items-center justify-center rounded-full bg-amber-100 px-1.5 py-1 text-[11px] font-bold text-amber-800"
              >
                {badge > 99 ? "99+" : badge}
              </span>
            )}

            {active && (
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0"
              />
            )}
          </Link>
        );
      })}
    </div>
  );
}

// =====================================================
// LOADING / ERROR / EMPTY STATES
// =====================================================

function NavigationStatus({
  status,
  error,
  onRetry,
}: {
  status: ReturnType<
    typeof useEssNavigation
  >["status"];
  error: string | null;
  onRetry: () => void;
}) {
  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading employee navigation"
        className="space-y-3 p-3"
      >
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-11 animate-pulse rounded-lg bg-slate-100"
          />
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <p
          role="alert"
          className="text-xs leading-5 text-amber-900"
        >
          {error ||
            "Employee navigation could not be loaded."}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-300 px-3 text-xs font-bold text-amber-900"
        >
          <RefreshCw className="size-4" />
          Retry
        </button>
      </div>
    );
  }

  if (status === "not_linked") {
    return (
      <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        Your account is not linked to an employee
        record. Please contact HR.
      </p>
    );
  }

  if (status === "forbidden") {
    return (
      <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
        Employee portal access is unavailable.
      </p>
    );
  }

  return null;
}

// =====================================================
// EMPLOYEE PORTAL NAVIGATION
// =====================================================

export function EssPortalNavigation() {
  const pathname =
    usePathname() || "/app/me";

  const {
    status,
    items,
    error,
    reload,
  } = useEssNavigation();

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [approvalCount, setApprovalCount] =
    useState<number | null>(null);

  const hasApprovals =
    status === "ready" &&
    items.some(
      (item) =>
        item.code === "ESS_APPROVALS" &&
        !item.workingOnIt,
    );

  // ---------------------------------------------------
  // CLOSE MOBILE MENU ON NAVIGATION
  // ---------------------------------------------------

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // ---------------------------------------------------
  // ESCAPE KEY CLOSES MOBILE MENU
  // ---------------------------------------------------

  useEffect(() => {
    if (!mobileOpen) return;

    function onKeyDown(
      event: KeyboardEvent,
    ) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    window.addEventListener(
      "keydown",
      onKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        onKeyDown,
      );
    };
  }, [mobileOpen]);

  // ---------------------------------------------------
  // GET REAL APPROVAL COUNTS
  // ---------------------------------------------------

  useEffect(() => {
    if (!hasApprovals) {
      setApprovalCount(null);
      return;
    }

    let active = true;

    async function loadCount() {
      try {
        const response =
          await getInboxCounts();

        if (!active) return;

        const count = response?.pending;

        setApprovalCount(
          typeof count === "number" &&
            Number.isFinite(count)
            ? Math.max(0, count)
            : null,
        );
      } catch {
        if (active) {
          setApprovalCount(null);
        }
      }
    }

    void loadCount();

    return () => {
      active = false;
    };
  }, [hasApprovals]);

  const navigationContent =
    status === "ready" ? (
      items.length > 0 ? (
        <NavEntries
          items={items}
          pathname={pathname}
          approvalCount={approvalCount}
          onNavigate={() => {
            setMobileOpen(false);
          }}
        />
      ) : (
        <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs leading-5 text-slate-500">
          No Employee menu items have been
          configured for your account.
        </p>
      )
    ) : (
      <NavigationStatus
        status={status}
        error={error}
        onRetry={reload}
      />
    );

  return (
    <>
      {/* ===========================================
          DESKTOP NAVIGATION
          =========================================== */}
      <aside
        aria-label="Employee portal sidebar"
        className="hidden w-60 shrink-0 lg:block xl:w-64"
      >
        <div className="sticky top-5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="border-b border-slate-100 px-3 pb-3 pt-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              My Space
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Employee Self-Service
            </p>
          </div>

          <nav
            aria-label="Employee desktop navigation"
            className="mt-3"
          >
            {navigationContent}
          </nav>
        </div>
      </aside>

      {/* ===========================================
          MOBILE NAVIGATION BUTTON
          =========================================== */}
      <div className="mb-4 lg:hidden">
        <button
          type="button"
          aria-label="Open Employee navigation"
          aria-expanded={mobileOpen}
          aria-controls="ess-mobile-navigation"
          onClick={() =>
            setMobileOpen(true)
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm"
        >
          <Menu className="size-5" />
          Employee Menu
        </button>
      </div>

      {/* ===========================================
          MOBILE DRAWER
          =========================================== */}
      {mobileOpen && (
        <>
          <button
            type="button"
            aria-label="Close Employee navigation"
            onClick={() =>
              setMobileOpen(false)
            }
            className="fixed inset-0 z-[80] bg-black/45 lg:hidden"
          />

          <aside
            id="ess-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Employee navigation"
            className="fixed inset-y-0 start-0 z-[90] flex w-[min(88vw,320px)] flex-col bg-white shadow-2xl lg:hidden"
          >
            <div className="flex min-h-16 items-center justify-between border-b border-slate-200 px-5">
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  My Space
                </p>

                <p className="text-xs text-slate-500">
                  Employee Self-Service
                </p>
              </div>

              <button
                type="button"
                aria-label="Close menu"
                onClick={() =>
                  setMobileOpen(false)
                }
                className="flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav
              aria-label="Employee mobile navigation"
              className="min-h-0 flex-1 overflow-y-auto p-4"
            >
              {navigationContent}
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
