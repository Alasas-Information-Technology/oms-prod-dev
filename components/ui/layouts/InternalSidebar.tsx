"use client";

import { Icon } from "@iconify/react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useInternalNavigation } from "@/hooks/useInternalNavigation";
import { useFestival } from "@/components/festival/FestivalProvider";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { getInboxCounts } from "@/lib/approval";
import AccountDropdown from "./AccountDropdown";
import { InternalHeaderUtilities } from "./InternalHeader";
import { internalSidebarIcons } from "./internal-sidebar-icons";

function ApprovalsBadge({ userId, assigned }: { userId?: string; assigned: number }) {
  const { data } = useQuery({
    queryKey: ["sidebar-badge", userId, "approvals"],
    queryFn: ({ signal }) => getInboxCounts(signal),
    retry: false,
  });
  const count = (data?.pending ?? 0) + assigned;

  if (!count || count <= 0) return null;
  return (
    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold px-1.5 shadow-sm">
      {count}
    </span>
  );
}

export function InternalSidebar() {
  const pathname = usePathname();
  const { isMobile, open, setOpenMobile } = useSidebar();
  const { user, navGroups, pending } = useInternalNavigation();
  const { festival, mode, platformEnabled: festivalsPlatformEnabled } = useFestival();
  const isChristmas = festival?.code === "CHRISTMAS" && mode !== "off";
  const isExpanded = isMobile || open;
  const closeMobileSidebar = () => {
    if (isMobile) setOpenMobile(false);
  };
  const mounted = Boolean(user);
  // Compute strictly ONE active leaf URL across the entire application hierarchy (Part 6)
  const activeUrl = React.useMemo(() => {
    if (!pathname) return "/app";
    if (pathname === "/" || pathname === "/app") return "/app";

    // Collect all candidate leaf navigable URLs
    const leafUrls: string[] = [];
    navGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.items && item.items.length > 0) {
          item.items.forEach((sub) => leafUrls.push(sub.url));
        } else if (item.url) {
          leafUrls.push(item.url);
        }
      });
    });

    // 1. Exact match with query parameters if present (client-side only after mount)
    if (mounted && typeof window !== "undefined" && window.location.search) {
      const fullUrl = `${pathname}${window.location.search}`;
      const exactWithQuery = leafUrls.find((u) => u === fullUrl);
      if (exactWithQuery) return exactWithQuery;
    }

    // 2. Exact match on pathname first
    const exact = leafUrls.find((u) => u === pathname || u.split("?")[0] === pathname);
    if (exact) return exact;

    // 3. Most specific (longest) prefix match for dynamic detail pages
    const prefixMatches = leafUrls
      .filter((u) => u !== "/app" && pathname.startsWith(u.split("?")[0]))
      .sort((a, b) => b.length - a.length);

    return prefixMatches[0] || pathname;
  }, [pathname, navGroups, mounted]);

  return (
    <Sidebar
      id="internal-sidebar"
      collapsible="icon"
      className="z-40 border-internal-nav-edge bg-internal-nav-surface select-none overflow-hidden motion-reduce:transition-none print:hidden"
    >
      <div className="flex h-full min-h-0 flex-col bg-internal-nav-surface text-internal-nav-foreground">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-internal-nav-foreground/10 dark:border-sidebar-border px-4">
          <Link
            href="/app"
            aria-label="RASIKH home"
            onNavigate={closeMobileSidebar}
            className="flex h-12 min-w-12 items-center gap-3 rounded-lg px-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-internal-nav-foreground"
          >
            <Image src="/logos/logo.png" alt="" width={36} height={36} className="size-9 shrink-0 object-contain" priority />
            {isExpanded && <span className="whitespace-nowrap text-base font-semibold">RASIKH</span>}
          </Link>
          {isMobile && (
            <Button type="button" variant="ghost" size="icon" aria-label="Close navigation" onClick={closeMobileSidebar} className="size-11 text-internal-nav-foreground hover:bg-internal-nav-foreground/10 hover:text-internal-nav-foreground">
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

        <SidebarContent className="gap-0 overflow-x-hidden overflow-y-auto! overscroll-contain py-2 [scrollbar-width:none]">
          <nav aria-label="Main navigation">
            {navGroups.map((group) => (
              <SidebarGroup key={group.id} className="px-4 py-0 [&+&]:mt-3 [&+&]:border-t [&+&]:border-internal-nav-foreground/10 dark:[&+&]:border-sidebar-border [&+&]:pt-3">
                {group.groupLabel && (
                  <div className={cn(
                    "flex h-6 items-center whitespace-nowrap px-3 text-xs font-semibold uppercase tracking-[0.08em] text-internal-nav-foreground/70",
                    !isExpanded && "invisible"
                  )}>
                    {group.groupLabel}
                  </div>
                )}

                <SidebarMenu className="gap-1">
                  {group.items.map((item) => {
                    if (!item.url) return null;
                    if (item.id === "sub-festival-themes" && !festivalsPlatformEnabled) return null;
                    const isActive = item.url === activeUrl;
                    const rowClass = cn(
                      "relative flex h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg pr-2.5 pl-3.5 text-left text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-internal-nav-foreground",
                      isActive
                        ? isChristmas
                          ? "isolate bg-primary text-primary-foreground font-semibold"
                          : "bg-primary text-internal-nav-active-foreground font-semibold"
                        : "text-internal-nav-foreground/80 hover:bg-internal-nav-foreground/10 hover:text-internal-nav-foreground",
                    );
                    return (
                      <SidebarMenuItem key={item.id}>
                        <Link href={item.url} onNavigate={closeMobileSidebar} className={rowClass}
                          aria-current={isActive ? "page" : undefined} aria-label={item.title}>
                          {isActive && isChristmas && (
                            <img
                              src="/images/illustrations/christmas/christmas-nav.avif"
                              alt=""
                              aria-hidden="true"
                              data-festival-decoration="christmas-nav"
                              className="festival-nav-image pointer-events-none absolute inset-y-0 right-0 h-full w-auto max-w-none object-right print:hidden"
                            />
                          )}
                          {isActive && festival?.code === "NEW_YEAR" && (
                            <img
                              src="/images/illustrations/new-year/new-year-nav.svg"
                              alt=""
                              aria-hidden="true"
                              data-festival-decoration="new-year-nav"
                              className="festival-nav-image pointer-events-none absolute inset-y-0 right-0 h-full w-auto max-w-none object-right print:hidden"
                            />
                          )}
                          <Icon icon={internalSidebarIcons[item.id]} aria-hidden="true" className="relative z-10 size-5! shrink-0" />
                          {isExpanded && <span className="relative z-10 min-w-0 flex-1 truncate">{item.title}</span>}
                          {isExpanded && item.id === "nav-approvals" && (
                            <ApprovalsBadge userId={user?.userId} assigned={pending} />
                          )}
                        </Link>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </nav>
        </SidebarContent>

        {isMobile && (
          <div role="group" aria-label="Workspace tools" className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card px-4 py-1 text-card-foreground">
            <span className="text-xs font-medium text-muted-foreground">Workspace tools</span>
            <div className="flex items-center">
              <InternalHeaderUtilities onNavigate={closeMobileSidebar} />
            </div>
          </div>
        )}
        <div className="shrink-0 border-t border-internal-nav-foreground/10 px-4 py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <AccountDropdown
            portal="internal"
            inSidebar
            showLabel={isExpanded}
            side={isMobile ? "top" : "right"}
            onNavigate={closeMobileSidebar}
          />
        </div>
      </div>
    </Sidebar>
  );
}

// Re-export as AppSidebar for backward compatibility
export { InternalSidebar as AppSidebar };
