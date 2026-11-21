"use client";

import { Icon } from "@iconify/react";
import Link from "next/link";
import { AnimatedThemeToggler } from "../animated-theme-toggler";
import { GlobalSearch } from "../global-search";
import Notification from "./notification-dropdown";
import { useSidebar } from "../sidebar";
import { Button } from "@/components/ui/button";
import { getNeedsAttentionSummary } from "@/lib/fixtures/dashboard-attention.fixtures";
import { AppBreadcrumb } from "./app-breadcrumb";
import { shellIcons } from "./internal-shell-icons";
import { usePageBar } from "./page-bar-context";

const themeIcons = { light: shellIcons.sun, dark: shellIcons.moon };

export function InternalHeader() {
  const { isMobile, openMobile, toggleSidebar } = useSidebar();
  const { totalCount } = getNeedsAttentionSummary();
  const { actions } = usePageBar();

  return (
    <header className="z-30 grid min-h-16 w-full shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-border bg-card px-3 text-card-foreground sm:gap-x-4 sm:px-4 xl:grid-cols-[minmax(0,1fr)_auto_auto] print:hidden">
      <div className="flex min-w-0 items-center gap-2 py-2 sm:gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-card-foreground"
          onClick={toggleSidebar}
          aria-label="Toggle internal sidebar"
          aria-expanded={isMobile ? openMobile : undefined}
        >
          <Icon icon={shellIcons.menu} className="size-5!" aria-hidden="true" />
        </Button>
        <span className="hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />
        <AppBreadcrumb className="min-w-0 overflow-hidden" />
      </div>

      <div
        id="page-bar-actions-slot"
        className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center justify-end gap-2 border-t border-border py-2 empty:hidden xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:border-t-0"
      >
        {actions}
      </div>

      <div className="col-start-2 row-start-1 flex items-center gap-0.5 py-2 sm:gap-1 xl:col-start-3">
        <GlobalSearch />
        <div className="ml-1 flex items-center border-l border-border pl-1 sm:ml-2 sm:pl-2">
          {totalCount > 0 && (
            <Link
              href="/app/requests?tab=needs-my-action"
              className="relative flex size-11 items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-500/10 focus-visible:outline-2 focus-visible:outline-ring dark:text-amber-400"
              aria-label={`${totalCount} items need your attention`}
            >
              <Icon icon={shellIcons.attention} className="size-5" aria-hidden="true" />
              <span className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-amber-100 px-1 text-[10px] font-semibold leading-none tabular-nums dark:bg-amber-950" aria-hidden="true">
                {totalCount > 99 ? "99+" : totalCount}
              </span>
            </Link>
          )}
          <Notification />
          <AnimatedThemeToggler variant="circle" duration={600} icons={themeIcons} className="size-11 rounded-lg text-muted-foreground hover:bg-muted hover:text-card-foreground" />
        </div>
      </div>
    </header>
  );
}

// Re-export as AppTopbar for backward compatibility
export { InternalHeader as AppTopbar };
