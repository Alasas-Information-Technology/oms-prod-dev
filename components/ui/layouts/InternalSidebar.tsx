"use client";

import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import {
  getFilteredNavGroups,
  InternalNavGroup,
  NavUserContext,
} from "@/lib/navigation/internal-nav";
import { cn } from "@/lib/utils";
import {
  getActivePersonaId,
  PERSONA_AUTH_MAP
} from "@/src/lib/demo-data/persona-auth";
import { getReviewList } from "@/lib/vendor-compliance/api";
import { ChevronRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { getInboxCounts } from "@/lib/approval";
import { requestsApi } from "@/lib/requisition/requests-api";
import AccountDropdown from "./AccountDropdown";
import { InternalHeaderUtilities } from "./InternalHeader";
import { internalSidebarIcons } from "./internal-sidebar-icons";

function MyRequestsBadge({ userId }: { userId?: string }) {
  const [count, setCount] = React.useState<number | null>(null);
  React.useEffect(() => {
    let mounted = true;
    requestsApi
      .getOpenCount()
      .then((res) => {
        if (mounted && typeof res?.count === "number" && res.count > 0) {
          setCount(res.count);
        } else if (mounted) {
          setCount(null);
        }
      })
      .catch(() => {
        if (mounted) setCount(null);
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  if (!count) return null;
  return (
    <span
      data-testid="my-requests-nav-badge"
      className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold bg-primary text-secondary-foreground dark:text-primary-foreground tabular-nums ml-auto"
    >
      {count}
    </span>
  );
}

function ApprovalsBadge({ personaId }: { personaId?: string }) {
  const [count, setCount] = React.useState<number | null>(null);
  React.useEffect(() => {
    let mounted = true;
    getInboxCounts()
      .then((res) => {
        if (mounted && res?.pending) {
          setCount(res.pending);
        } else if (mounted) {
          setCount(null);
        }
      })
      .catch(() => {
        // Fallback gracefully
      });
    return () => {
      mounted = false;
    };
  }, [personaId]);

  if (!count || count <= 0) return null;
  return (
    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-primary text-secondary-foreground dark:text-primary-foreground text-[11px] font-bold px-1.5 shadow-sm">
      {count}
    </span>
  );
}

function VendorDocsWaitingBadge({ userId }: { userId?: string }) {
  const [count, setCount] = React.useState<number | null>(null);
  React.useEffect(() => {
    let mounted = true;
    getReviewList("WAITING", 1)
      .then((res) => {
        if (mounted && res?.counts?.WAITING > 0) {
          setCount(res.counts.WAITING);
        } else if (mounted) {
          setCount(null);
        }
      })
      .catch(() => {
        if (mounted) setCount(null);
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  if (!count || count <= 0) return null;
  return (
    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-primary text-secondary-foreground dark:text-primary-foreground text-[11px] font-bold px-1.5 shadow-sm tabular-nums">
      {count}
    </span>
  );
}

/**
 * Internal Portal Sidebar Component (Part 1, Part 2 & APP-SHELL-SPEC Part 6)
 *
 * Distinct from VendorSidebar:
 * - Gated on real RBAC permissions from internal-nav.ts
 * - Items the user lacks permissions for are ABSENT (never disabled)
 * - Approvals is NOT a standalone nav item (lives in Requests)
 * - Administration group renders ONLY for SYSTEM_ADMIN
 */
export function InternalSidebar() {
  const pathname = usePathname();
  const { isMobile, open, setOpen, setOpenMobile } = useSidebar();
  const { user } = useAuth();
  const [hovered, setHovered] = React.useState(false);
  const [keyboardFocus, setKeyboardFocus] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const railRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isMobile || (!hovered && !keyboardFocus)) return;

    // The account menu is portalled and can restore focus after the pointer has left.
    const handleOutsidePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || railRef.current?.contains(event.target as Node)) return;
      setHovered(false);
      setKeyboardFocus(false);
      if (open) setOpen(false);
    };
    document.addEventListener("pointermove", handleOutsidePointer);
    return () => document.removeEventListener("pointermove", handleOutsidePointer);
  }, [hovered, isMobile, keyboardFocus, open, setOpen]);
  const isExpanded = isMobile || open || hovered || keyboardFocus || accountOpen;
  const closeMobileSidebar = () => {
    if (isMobile) setOpenMobile(false);
  };

  const [mounted, setMounted] = React.useState(false);
  const [personaTick, setPersonaTick] = React.useState(0);

  React.useEffect(() => {
    setMounted(true);
    const handlePersonaChange = () => {
      setPersonaTick((t) => t + 1);
    };
    window.addEventListener("diez-persona-changed", handlePersonaChange);
    window.addEventListener("storage", handlePersonaChange);
    return () => {
      window.removeEventListener("diez-persona-changed", handlePersonaChange);
      window.removeEventListener("storage", handlePersonaChange);
    };
  }, []);

  // Build resolved user context combining active JWT session with demo persona fallback
  const userContext: NavUserContext = React.useMemo(() => {
    if (user && user.roles && user.roles.length > 0) {
      const isSuper =
        user.username?.toLowerCase() === "admin" ||
        user.roles.includes("SUPER_ADMIN") ||
        user.roles.includes("SUPERADMIN") ||
        Boolean(user.isSuperAdmin);

      return {
        userId: user.userId,
        username: user.username,
        roles: isSuper && !user.roles.includes("SUPER_ADMIN")
          ? ["SUPER_ADMIN", ...user.roles]
          : user.roles,
        permissions: isSuper && !user.permissions?.includes("*")
          ? ["*", ...(user.permissions || [])]
          : (user.permissions || []),
        scopes: user.scopes || [],
        isSystemAdmin: !isSuper && (user.roles.includes("SYSTEM_ADMIN") || user.roles.includes("ADMIN")),
        isSuperAdmin: isSuper,
      };
    }

    // Only read client-side localStorage AFTER mount to avoid SSR hydration mismatch
    if (mounted && typeof window !== "undefined") {
      const diezStored = localStorage.getItem("diez_active_persona");
      if (diezStored) {
        try {
          const parsed = JSON.parse(diezStored);
          if (parsed && parsed.roles && parsed.permissions) {
            const isSuper =
              parsed.roles.includes("SUPER_ADMIN") ||
              parsed.id === "ADMINISTRATOR" ||
              parsed.id === "usr-superadmin";

            return {
              userId: parsed.userId || parsed.id,
              username: parsed.name,
              roles: parsed.roles,
              permissions: parsed.permissions,
              scopes: [],
              isSystemAdmin: !isSuper && (parsed.roles.includes("SYSTEM_ADMIN") || parsed.roles.includes("ADMIN")),
              isSuperAdmin: isSuper,
            };
          }
        } catch { }
      }

      // Client-side demo fallback
      const personaId = getActivePersonaId();
      const config = PERSONA_AUTH_MAP[personaId];
      if (config) {
        const isSuper =
          personaId === "usr-superadmin" ||
          config.roles.includes("SUPER_ADMIN") ||
          config.roles.includes("SUPERADMIN");

        return {
          userId: personaId,
          username: personaId.replace("usr-", ""),
          roles: config.roles,
          permissions: config.permissions,
          scopes: config.scopes,
          isSystemAdmin: !isSuper && (config.roles.includes("SYSTEM_ADMIN") || config.roles.includes("ADMIN")),
          isSuperAdmin: isSuper,
        };
      }
    }

    // Safe default for internal staff (used during SSR and initial hydration)
    return {
      roles: ["DEPARTMENT_REQUESTOR", "REQUESTOR"],
      permissions: ["REQUISITION.VIEW", "REQUISITION.CREATE"],
      scopes: [],
      isSystemAdmin: false,
      isSuperAdmin: false,
    };
  }, [user, personaTick, mounted]);

  // Compute filtered nav groups based on RBAC rules (Part 2.1 & 2.2)
  const navGroups: InternalNavGroup[] = React.useMemo(() => {
    return getFilteredNavGroups(userContext);
  }, [userContext]);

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

  // Track expanded groups: only the group containing the active route expands by default (Part 6)
  const [openItems, setOpenItems] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const nextOpen: Record<string, boolean> = {};
    navGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (
          item.items &&
          item.items.some(
            (sub) =>
              sub.url === activeUrl ||
              activeUrl.split("?")[0] === sub.url.split("?")[0] ||
              pathname.startsWith(sub.url.split("?")[0]),
          )
        ) {
          nextOpen[item.title] = true;
        }
      });
    });
    setOpenItems(nextOpen);
  }, [activeUrl, navGroups, pathname]);

  const toggleItem = (title: string) => {
    setOpenItems((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <Sidebar
      collapsible="icon"
      overlay
      desktopExpanded={isExpanded}
      className="z-40 border-[#1C2042] dark:border-sidebar-border bg-[#282c52] dark:bg-sidebar select-none overflow-hidden motion-reduce:transition-none print:hidden"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        setHovered(false);
        if (open) setOpen(false);
      }}
      onPointerDown={() => setKeyboardFocus(false)}
      onFocus={(event) => {
        if (event.currentTarget.contains(event.target) && event.target.matches(":focus-visible")) {
          setKeyboardFocus(true);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false);
      }}
    >
      <div ref={railRef} className="flex h-full min-h-0 flex-col bg-[#282c52] text-white dark:bg-sidebar">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 dark:border-sidebar-border px-4">
          <Link
            href="/app"
            aria-label="RASIKH home"
            onNavigate={closeMobileSidebar}
            className="flex h-12 min-w-12 items-center gap-3 rounded-lg px-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
          >
            <Image src="/logos/logo.png" alt="" width={36} height={36} className="size-9 shrink-0 object-contain" priority />
            {isExpanded && <span className="whitespace-nowrap text-base font-semibold">RASIKH</span>}
          </Link>
          {isMobile && (
            <Button type="button" variant="ghost" size="icon" aria-label="Close navigation" onClick={closeMobileSidebar} className="size-11 text-white hover:bg-white/10 hover:text-white">
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

        <SidebarContent className="gap-0 overflow-x-hidden overflow-y-auto! overscroll-contain py-2 [scrollbar-width:none]">
          <nav aria-label="Main navigation">
            {navGroups.map((group) => (
              <SidebarGroup key={group.id} className="px-4 py-0 [&+&]:mt-3 [&+&]:border-t [&+&]:border-white/10 dark:[&+&]:border-sidebar-border [&+&]:pt-3">
                {group.groupLabel && (
                  <div className={cn(
                    "flex h-6 items-center whitespace-nowrap px-3 text-xs font-semibold uppercase tracking-[0.08em] text-white/70",
                    !isExpanded && "invisible"
                  )}>
                    {group.groupLabel}
                  </div>
                )}

                <SidebarMenu className="gap-1">
                  {group.items.map((item) => {
                    const hasSubItems = Boolean(item.items?.length);
                    const hasActiveChild = item.items?.some((sub) => sub.url === activeUrl);
                    const isDirectActive = item.url === activeUrl;
                    const isActive = isDirectActive || Boolean(hasActiveChild);
                    const submenuOpen = openItems[item.title] ?? Boolean(hasActiveChild);
                    const isOpen = isExpanded && submenuOpen;
                    const submenuId = `internal-sidebar-${item.id}`;
                    const rowClass = cn(
                      "flex h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg pr-2.5 pl-3.5 text-left text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white",
                      isActive
                        ? "bg-primary text-[#101432] font-semibold"
                        : "text-white/80 hover:bg-white/10 hover:text-white",
                    );
                    const rowContent = (
                      <>
                        <Icon icon={internalSidebarIcons[item.id]} aria-hidden="true" className="size-5! shrink-0" />
                        {isExpanded && <span className="min-w-0 flex-1 truncate">{item.title}</span>}
                        {isExpanded && hasSubItems && (
                          <ChevronRight aria-hidden="true" className={cn("size-3.5 shrink-0 opacity-70 transition-transform motion-reduce:transition-none", isOpen && "rotate-90")} />
                        )}
                        {item.id === "nav-approvals" && (
                          <span hidden={!isExpanded}>
                            <ApprovalsBadge personaId={userContext.userId} />
                          </span>
                        )}
                      </>
                    );

                    return (
                      <SidebarMenuItem key={item.id}>
                        {hasSubItems ? (
                          <button
                            type="button"
                            aria-label={item.title}
                            aria-expanded={Boolean(isOpen)}
                            aria-controls={isOpen ? submenuId : undefined}
                            className={cn(rowClass, "cursor-pointer")}
                            onClick={() => {
                              if (!isExpanded) setOpen(true);
                              toggleItem(item.title);
                            }}
                          >
                            {rowContent}
                          </button>
                        ) : (
                          <Link
                            href={item.url || "#"}
                            aria-label={item.title}
                            aria-current={isDirectActive ? "page" : undefined}
                            className={rowClass}
                            onNavigate={closeMobileSidebar}
                          >
                            {rowContent}
                          </Link>
                        )}

                        {submenuOpen && hasSubItems && (
                          <SidebarMenuSub
                            id={submenuId}
                            hidden={!isOpen}
                            className="my-1 ml-4 gap-1 border-l border-white/10 pl-3"
                          >
                            {item.items?.map((sub) => {
                              const isSubActive = sub.url === activeUrl;
                              return (
                                <SidebarMenuSubItem key={sub.id ?? `${sub.url}:${sub.title}`}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={isSubActive}
                                    className={cn(
                                      "h-10 gap-2 rounded-lg px-3 text-[13.5px] font-medium focus-visible:ring-white focus-visible:ring-inset",
                                      isSubActive ? "bg-white/15! text-white!" : "text-white/80 hover:bg-white/10 hover:text-white"
                                    )}
                                  >
                                    <Link href={sub.url} aria-current={isSubActive ? "page" : undefined} onNavigate={closeMobileSidebar}>
                                      <span className="min-w-0 flex-1 truncate">{sub.title}</span>
                                      {sub.id === "sub-approvals" && <ApprovalsBadge personaId={userContext.userId} />}
                                      {sub.id === "sub-my-requests" && <MyRequestsBadge userId={userContext.userId} />}
                                      {sub.id === "sub-vendor-documents-review" && (
                                        <VendorDocsWaitingBadge userId={userContext.userId} />
                                      )}
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        )}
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
        <div className="shrink-0 border-t border-white/10 px-4 py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <AccountDropdown
            portal="internal"
            inSidebar
            showLabel={isExpanded}
            side={isMobile ? "top" : "right"}
            onOpenChange={setAccountOpen}
            onNavigate={closeMobileSidebar}
          />
        </div>
      </div>
    </Sidebar>
  );
}

// Re-export as AppSidebar for backward compatibility
export { InternalSidebar as AppSidebar };
