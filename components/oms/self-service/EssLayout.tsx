
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Home,
  UserRound,
  UsersRound,
  ShieldCheck,
  Files,
  CalendarDays,
  ClipboardCheck,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

import {
  EssNavigationProvider,
  useEssNavigation,
  type EssMenuCode,
} from "./EssNavigationContext";

const ICONS: Record<
  EssMenuCode,
  LucideIcon
> = {
  ESS_HOME: Home,
  ESS_PROFILE: UserRound,
  ESS_DOCUMENTS: Files,
  ESS_LEAVE: CalendarDays,
  ESS_APPROVALS: ClipboardCheck,
  ESS_TEAM: UsersRound,
  ESS_SECURITY: ShieldCheck,
};

function MySpaceContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const {
    status,
    items,
    error,
    reload,
  } = useEssNavigation();

  return (
    <div className="min-h-full bg-background">
      <div className="border-b border-border/70 bg-card/80">
        <div className="mx-auto w-full max-w-[1500px] px-4 pt-4 sm:px-6 lg:px-8">
          <div className="mb-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              DIEZ OMS · Employee Portal
            </p>

            <h1 className="mt-1 font-display text-xl font-bold text-foreground">
              My Space
            </h1>
          </div>

          {status === "loading" && (
            <div
              role="status"
              aria-label="Loading navigation"
              className="flex gap-3 overflow-hidden pb-2"
            >
              {[84, 110, 130, 110, 100].map(
                (width, index) => (
                  <div
                    key={index}
                    className="h-9 shrink-0 animate-pulse rounded-md bg-muted"
                    style={{ width }}
                  />
                ),
              )}
            </div>
          )}

          {status === "ready" &&
            items.length > 0 && (
              <nav
                aria-label="My Space navigation"
                className="flex max-w-full gap-1 overflow-x-auto pb-px"
              >
                {items.map((item) => {
                  const Icon = ICONS[item.code];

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
                      className={cn(
                        "inline-flex min-h-10 shrink-0 items-center gap-2",
                        "rounded-t-md border-b-2 px-3 py-2",
                        "text-xs font-semibold transition-colors sm:text-sm",
                        active
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />

                      <span>{item.label}</span>

                      {item.workingOnIt && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Working on it
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}

          {status === "ready" &&
            items.length === 0 && (
              <p className="pb-3 text-xs text-muted-foreground">
                Your My Space navigation has
                not been configured yet.
              </p>
            )}

          {status === "not_linked" && (
            <p
              role="status"
              className="pb-3 text-xs text-muted-foreground"
            >
              Your account is not linked to an
              active employee record. Please
              contact HR.
            </p>
          )}

          {status === "forbidden" && (
            <p
              role="status"
              className="pb-3 text-xs text-muted-foreground"
            >
              Your session could not be verified.
              Please sign in again.
            </p>
          )}

          {status === "error" && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 pb-3"
            >
              <p className="text-xs text-muted-foreground">
                {error ??
                  "Navigation is temporarily unavailable."}
              </p>

              <button
                type="button"
                onClick={reload}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <RefreshCw className="size-3.5" />
                Retry
              </button>
            </div>
          )}
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1500px] space-y-6 px-4 py-5 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

export function EssLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EssNavigationProvider>
      <MySpaceContent>
        {children}
      </MySpaceContent>
    </EssNavigationProvider>
  );
}
