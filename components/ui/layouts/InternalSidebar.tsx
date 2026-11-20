"use client";

import { pendingCountForUser } from "@/components/oms/requests/foundation/requisition.mock";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { ChevronRight } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { getInboxCounts } from "@/lib/approval";
import { requestsApi } from "@/lib/requisition/requests-api";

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
      className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold bg-primary text-primary-foreground tabular-nums ml-auto"
    >
      {count}
    </span>
  );
}

function ApprovalsBadge({ personaId, roles }: { personaId?: string, roles?: string[] }) {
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
    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-primary text-[#101432] text-[11px] font-bold px-1.5 shadow-sm">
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
export function InternalSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { user } = useAuth();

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
        Boolean((user as any).isSuperAdmin);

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
  }, [activeUrl, navGroups]);

  const toggleItem = (title: string) => {
    setOpenItems((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <Sidebar

      collapsible="icon"
      className="border-r border-[#1C2042] select-none w-[240px] data-[state=collapsed]:w-[56px] print:hidden"
      {...props}
    >
      <SidebarContent
        className="pb-6 px-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden 
        bg-[#282c52] dark:bg-accent-dark bg-cover bg-center bg-no-repeat"
      // style={{ backgroundImage: "url('/images/sidebar-image.jpg')" }}
      >

        {/* Application Header */}
        <div
          className={cn(
            "h-14 md:h-15 shrink-0 w-full z-30 flex items-center print:hidden border-b border-white/10 transition-all",
            isCollapsed ? "justify-center px-0" : "justify-between px-4"
          )}
        >
          <Link href="/app" className="flex items-center justify-center">
            <Image src="/logos/logo.png" alt="DIEZ_logo" width={40} height={40} style={{ width: "auto", height: "auto" }} priority />
          </Link>
          {
            isCollapsed ? "" : (
              <span className="font-semibold text-base text-card">RASIKH</span>

            )
          }
        </div>

        <LayoutGroup id="internal-sidebar-nav">
          <TooltipProvider delayDuration={400}>
            {navGroups.map((group, gIdx) => {
              // Check if any leaf in this group is active (for 2px accent bar on group label)
              const isGroupActive = group.items.some(
                (item) =>
                  (item.url && item.url === activeUrl) ||
                  (item.items && item.items.some((sub) => sub.url === activeUrl))
              );

              return (
                <SidebarGroup
                  key={group.id || group.groupLabel || gIdx}
                  className={cn("py-0 transition-all", isCollapsed ? "px-0 items-center" : "px-2.5")}
                >
                  {/* Group label: high contrast text on dark navy */}
                  {!isCollapsed && (
                    <SidebarGroupLabel
                      suppressHydrationWarning
                      className={cn(
                        "text-xs font-semibold uppercase tracking-[0.08em] text-white/55 px-3 mb-2 flex items-center gap-2 relative",
                        gIdx === 0 ? "mt-2" : "mt-5",
                        isGroupActive && "text-white font-bold"
                      )}
                    >
                      {/* 2px accent bar on the left edge of the group label */}
                      {isGroupActive && (
                        <span
                          aria-hidden="true"
                          className="w-[2px] h-3.5 rounded-sm bg-primary -ml-2 shrink-0"
                        />
                      )}
                      <span>{group.groupLabel}</span>
                    </SidebarGroupLabel>
                  )}

                  <SidebarMenu className={cn("gap-1.5", isCollapsed && "items-center")}>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const hasSubItems = Boolean(item.items && item.items.length > 0);
                      const hasActiveChild = Boolean(
                        item.items && item.items.some((sub) => sub.url === activeUrl || pathname.startsWith(sub.url.split("?")[0]))
                      );
                      const isOpen = openItems[item.title] !== undefined ? openItems[item.title] : hasActiveChild;
                      const isDirectActive = item.url === activeUrl;
                      const isItemActive = isDirectActive || hasActiveChild;

                      if (hasSubItems) {
                        return (
                          <SidebarMenuItem
                            key={item.id || item.title}
                            className={cn(isCollapsed && "flex justify-center w-full")}
                          >
                            {isCollapsed ? (
                              // Collapsed state tooltip
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <SidebarMenuButton
                                    isActive={isItemActive}
                                    className={cn(
                                      "relative overflow-visible! size-10! p-0! justify-center! mx-auto rounded-md text-sm font-medium transition-colors",
                                      isItemActive
                                        ? "text-[#101432]! font-semibold [&>svg]:text-[#101432]!"
                                        : "text-white/75 hover:text-white hover:bg-white/10"
                                    )}
                                    onClick={() => toggleItem(item.title)}
                                  >
                                    {isItemActive && (
                                      <motion.div
                                        layoutId="sidebar-pill-collapsed"
                                        className="absolute inset-0 rounded-md bg-primary shadow-sm pointer-events-none"
                                        transition={{
                                          type: "spring",
                                          stiffness: 380,
                                          damping: 30,
                                          mass: 0.6,
                                        }}
                                      />
                                    )}
                                    <Icon className="relative z-10 h-5! w-5! shrink-0 mx-auto transition-transform duration-200" />
                                    <span className="sr-only">{item.title}</span>
                                  </SidebarMenuButton>
                                </TooltipTrigger>
                                <TooltipContent side="right" align="center" className="text-xs bg-[#1C2042] border-white/20 text-white shadow-xl">
                                  <p className="font-semibold text-white">{item.title}</p>
                                  <div className="mt-1 flex flex-col gap-1 border-t border-white/20 pt-1 text-[15px] text-white/70">
                                    {item.items!.map((sub) => (
                                      <span
                                        key={sub.id ?? `${sub.url}:${sub.title}`}
                                        className={cn(sub.url === activeUrl ? "font-bold text-secondary" : "text-white/70")}
                                      >
                                        {sub.title}
                                      </span>
                                    ))}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              // Expanded state collapsible menu
                              <>
                                <SidebarMenuButton
                                  isActive={isItemActive}
                                  className={cn(
                                    "relative overflow-visible! h-10 px-3 rounded-md text-[15px] font-medium transition-colors w-full justify-between cursor-pointer",
                                    isItemActive
                                      ? "text-[#101432]! shadow-sm font-semibold [&>div>svg]:text-[#101432]! [&>svg]:text-[#101432]!"
                                      : "text-white/80 hover:text-white hover:bg-white/10"
                                  )}
                                  onClick={() => toggleItem(item.title)}
                                >
                                  {isItemActive && (
                                    <motion.div
                                      layoutId="sidebar-pill-expanded"
                                      className="absolute inset-0 rounded-md bg-primary shadow-sm pointer-events-none"
                                      transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 30,
                                        mass: 0.6,
                                      }}
                                    />
                                  )}
                                  <div className="relative z-10 flex items-center gap-3 min-w-0">
                                    <Icon className="h-5! w-5! shrink-0 transition-transform duration-200" />
                                    <span className="truncate">{item.title}</span>
                                  </div>
                                  <ChevronRight
                                    className={cn(
                                      "relative z-10 h-4 w-4 transition-transform duration-200 shrink-0",
                                      isItemActive ? "text-[#101432]/90" : "text-white/50",
                                      isOpen && "rotate-90"
                                    )}
                                  />
                                </SidebarMenuButton>

                                {isOpen && (
                                  <SidebarMenuSub className="ml-4 pl-3.5 border-l-2 border-white/15 my-1 space-y-1">
                                    {item.items!.map((sub) => {
                                      const isSubActive = sub.url === activeUrl;
                                      return (
                                        <SidebarMenuSubItem key={sub.id ?? `${sub.url}:${sub.title}`} className="relative">
                                          <SidebarMenuSubButton
                                            asChild
                                            isActive={isSubActive}
                                            className={cn(
                                              "relative overflow-visible! h-9 px-3 rounded-md text-[13.5px] font-medium transition-colors",
                                              isSubActive
                                                ? "text-white font-medium"
                                                : "text-white/70 hover:text-white hover:bg-white/10"
                                            )}
                                          >
                                            <Link href={sub.url} className="relative flex items-center w-full min-w-0">
                                              {isSubActive && (
                                                <motion.div
                                                  layoutId="sidebar-sub-pill"
                                                  className="absolute inset-0 rounded-md bg-primary/20 shadow-2xs pointer-events-none"
                                                  transition={{
                                                    type: "spring",
                                                    stiffness: 380,
                                                    damping: 30,
                                                    mass: 0.6,
                                                  }}
                                                />
                                              )}
                                              <span className="relative z-10 truncate flex-1">{sub.title}</span>
                                              {sub.id === "sub-approvals" && (
                                                <span className="relative z-10">
                                                  <ApprovalsBadge personaId={userContext.userId || ""} roles={userContext.roles} />
                                                </span>
                                              )}
                                              {sub.id === "sub-my-requests" && (
                                                <span className="relative z-10">
                                                  <MyRequestsBadge userId={userContext.userId || ""} />
                                                </span>
                                              )}
                                            </Link>
                                          </SidebarMenuSubButton>
                                        </SidebarMenuSubItem>
                                      );
                                    })}
                                  </SidebarMenuSub>
                                )}
                              </>
                            )}
                          </SidebarMenuItem>
                        );
                      }

                      // Direct single link
                      const buttonNode = (
                        <SidebarMenuButton
                          asChild
                          isActive={isDirectActive}
                          className={cn(
                            "relative overflow-visible! h-10 rounded-md text-[15px] font-medium transition-colors",
                            isCollapsed
                              ? "size-10! p-0! justify-center! mx-auto"
                              : "px-3 w-full",
                            isDirectActive
                              ? "text-[#101432]! shadow-sm font-semibold [&>div>svg]:text-[#101432]! [&>svg]:text-[#101432]!"
                              : "text-white/80 hover:text-white hover:bg-white/10"
                          )}
                        >
                          <Link
                            href={item.url || "#"}
                            className={cn(
                              "relative flex items-center",
                              isCollapsed
                                ? "justify-center w-full h-full p-0 gap-0"
                                : "gap-3 w-full"
                            )}
                          >
                            {isDirectActive && (
                              <motion.div
                                layoutId={isCollapsed ? "sidebar-pill-collapsed" : "sidebar-pill-expanded"}
                                className="absolute inset-0 rounded-md bg-primary shadow-sm pointer-events-none"
                                transition={{
                                  type: "spring",
                                  stiffness: 380,
                                  damping: 30,
                                  mass: 0.6,
                                }}
                              />
                            )}
                            <Icon className={cn("relative z-10 h-5! w-5! shrink-0 transition-transform duration-200", isCollapsed && "mx-auto")} />
                            {!isCollapsed && <span className="relative z-10 truncate flex-1">{item.title}</span>}
                            {!isCollapsed && item.id === "nav-approvals" && (
                              <span className="relative z-10">
                                <ApprovalsBadge personaId={userContext.userId || ""} roles={userContext.roles} />
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      );

                      return (
                        <SidebarMenuItem
                          key={item.id || item.title}
                          className={cn(isCollapsed && "flex justify-center w-full")}
                        >
                          {isCollapsed ? (
                            <Tooltip>
                              <TooltipTrigger asChild>{buttonNode}</TooltipTrigger>
                              <TooltipContent side="right" align="center" className="text-xs">
                                {item.title}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            buttonNode
                          )}
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroup>
              );
            })}
          </TooltipProvider>
        </LayoutGroup>


      </SidebarContent>
    </Sidebar>
  );
}

// Re-export as AppSidebar for backward compatibility
export { InternalSidebar as AppSidebar };
