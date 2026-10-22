"use client";

import Link from "next/link";
import { AnimatedThemeToggler } from "../animated-theme-toggler";
import { GlobalSearch } from "../global-search";
import AccountDropdown from "./AccountDropdown";
import { AppLogo } from "./AppLogo";
import Notification from "./notification-dropdown";
import { useSidebar } from "../sidebar";
import { Menu, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getNeedsAttentionSummary } from "@/lib/fixtures/dashboard-attention.fixtures";

import { AppBreadcrumb } from "./app-breadcrumb";
import { usePageBar } from "./page-bar-context";

/**
 * Internal Portal Header Component (Part 1 & APP-SHELL-SPEC Part 3)
 *
 * Distinct from VendorHeader:
 * - Wordmark: "DIEZ · Outsource Management System"
 * - Standard theme header chrome (no vendor accent stripe)
 * - Search, Needs Attention badge, Notification, and Internal Account Dropdown
 */
export function InternalHeader() {
  const sidebarContext = useSidebar();
  const toggleSidebar = sidebarContext?.toggleSidebar;
  const { totalCount } = getNeedsAttentionSummary();
  const { actions } = usePageBar();

  return (
    <header className="h-14 shrink-0 w-full z-30 flex items-center justify-between px-3 sm:px-4 lg:px-6 gap-3 bg-card dark:bg-background border-b border-border/80 dark:border-border select-none print:hidden">
      {/* Left section: Sidebar toggle + (Logo if collapsed) + Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 mr-3 sm:mr-4">
        {toggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 shrink-0 p-0 text-foreground hover:bg-muted/60 cursor-pointer rounded-md border border-transparent hover:border-border/60 transition-colors"
            onClick={toggleSidebar}
            aria-label="Toggle internal sidebar"
          >
            <Menu className="h-4.5 w-4.5" />
          </Button>
        )}
        {!sidebarContext?.open ? (
          <>
            <Link
              href="/app"
              className="flex items-center gap-2 group cursor-pointer focus-visible:outline-none shrink-0"
              aria-label="Return to Dashboard"
            >
              <AppLogo className="h-6.5" />
            </Link>
            <div className="h-4 w-px bg-border/80 shrink-0 mx-0.5 sm:mx-1 hidden sm:block" />
          </>
        ) : (
          <div className="h-4 w-px bg-border/80 shrink-0 mx-0.5 sm:mx-1 hidden sm:block" />
        )}

        {/* Breadcrumbs moved to the app bar at the left after nav toggle */}
        <div className="min-w-0 overflow-hidden flex-1">
          <AppBreadcrumb />
        </div>
      </div>

      {/* Right section: Page Actions (if any) + Shrunk Searchbar + Utilities + Avatar */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 ml-auto">
        {/* Page Actions Slot */}
        <div id="page-bar-actions-slot" className="flex items-center gap-2 shrink-0">
          {actions}
        </div>

        {/* Shrunk Searchbar moved to the right */}
        <GlobalSearch />

        {/* Needs Attention Global Header Badge */}
        {totalCount > 0 && (
          <Link
            href="/app/requests?tab=needs-my-action"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-950 dark:text-amber-200 text-xs font-semibold border border-amber-500/30 transition-colors"
            title={`${totalCount} items need your attention`}
          >
            <CheckSquare className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="hidden xl:inline">Action</span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[11px] font-bold leading-none tabular-nums">
              {totalCount}
            </span>
          </Link>
        )}

        {/* Notifications */}
        <Notification />

        {/* Theme Toggle */}
        <AnimatedThemeToggler variant="circle" duration={600} />

        {/* Subtle Separator */}
        <div className="h-5 w-px bg-border/80 mx-0.5 hidden sm:block" />

        {/* Avatar / Account Dropdown */}
        <AccountDropdown showLabel />
      </div>
    </header>
  );
}

// Re-export as AppTopbar for backward compatibility
export { InternalHeader as AppTopbar };
