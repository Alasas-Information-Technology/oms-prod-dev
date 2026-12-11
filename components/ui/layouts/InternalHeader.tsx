"use client";

import { Icon } from "@iconify/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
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

export function InternalHeaderUtilities({ onNavigate }: { onNavigate?: () => void }) {
  const { totalCount } = getNeedsAttentionSummary();
  return (
    <>
      {totalCount > 0 && (
        <Link
          href="/app/requests?tab=needs-my-action"
          onNavigate={onNavigate}
          className="relative flex size-11 items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-500/10 focus-visible:outline-2 focus-visible:outline-ring dark:text-amber-400"
          aria-label={`${totalCount} items need your attention`}
        >
          <Icon icon={shellIcons.attention} className="size-5" aria-hidden="true" />
          <span className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-amber-100 px-1 text-[10px] font-semibold leading-none tabular-nums dark:bg-amber-950" aria-hidden="true">
            {totalCount > 99 ? "99+" : totalCount}
          </span>
        </Link>
      )}
      <Notification onNavigate={onNavigate} />
      <AnimatedThemeToggler variant="circle" duration={600} icons={themeIcons} className="size-11 rounded-lg text-muted-foreground hover:bg-muted hover:text-card-foreground" />
    </>
  );
}

export function InternalHeader() {
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar();
  const { actions } = usePageBar();
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (wasOpen.current && !openMobile && isMobile) mobileTrigger.current?.focus();
    wasOpen.current = openMobile;
  }, [isMobile, openMobile]);

  return (
    <header className="z-30! grid min-h-14 w-full shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-border/30 bg-card px-3 text-card-foreground max-md:pt-[env(safe-area-inset-top)] sm:gap-x-4 sm:px-4 md:min-h-16 xl:grid-cols-[minmax(0,1fr)_auto_auto] print:hidden">
      <div className="flex min-w-0 items-center gap-2 py-1 md:py-2 sm:gap-3">
        <Button
          ref={mobileTrigger}
          type="button"
          variant="ghost"
          aria-label="RASIKH navigation"
          aria-haspopup="dialog"
          aria-expanded={openMobile}
          onClick={toggleSidebar}
          className="h-11 min-w-0 gap-2 rounded-lg bg-transparent px-1.5 hover:bg-muted md:hidden"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-internal-nav-surface">
            <Image src="/logos/logo.png" alt="" width={24} height={24} className="size-6 object-contain" />
          </span>
          <span className="truncate text-sm font-semibold tracking-tight">RASIKH</span>
          <Icon icon={shellIcons.menu} className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle internal sidebar"
          aria-expanded={open}
          aria-controls="internal-sidebar"
          onClick={toggleSidebar}
          className="hidden size-11 shrink-0 rounded-lg bg-transparent text-muted-foreground hover:bg-muted md:inline-flex"
        >
          <Icon icon={shellIcons.menu} className="size-5" aria-hidden="true" />
        </Button>
        <AppBreadcrumb className="min-w-0 hidden md:block overflow-hidden" />
      </div>

      <div
        id="page-bar-actions-slot"
        className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center justify-end gap-2 border-t border-border py-2 empty:hidden xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:border-t-0"
      >
        {actions}
      </div>

      <div className="col-start-2 row-start-1 flex items-center gap-0.5 py-1 sm:gap-1 md:py-2 xl:col-start-3">
        <GlobalSearch className="max-md:bg-muted/65 max-md:px-3 max-md:font-medium max-md:text-card-foreground max-md:active:bg-muted" />
        <div className="ml-1 hidden items-center border-l border-border pl-1 sm:ml-2 sm:pl-2 md:flex">
          {!isMobile && <InternalHeaderUtilities />}
        </div>
      </div>
    </header>
  );
}

// Re-export as AppTopbar for backward compatibility
export { InternalHeader as AppTopbar };
