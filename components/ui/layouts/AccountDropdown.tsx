"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { FestivalSlot, useFestival } from "@/components/festival/FestivalProvider";
import type { FestivalMode } from "@/lib/festival/types";
import { cn } from "@/lib/utils";
import {
    ChevronRight,
    Loader2,
    LogOut,
    ShieldCheck,
    UserRound,
    Building2,
    HelpCircle,
    ChevronDown,
    Check,
    Copy,
    Shield,
    Sparkles,
    type LucideIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { useState, useEffect, useCallback } from "react";

// ─── Theme Configurations ──────────────────────────────────────────────────

const ICON_THEMES = {
    primary: "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white",
    indigo: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:bg-amber-600 group-hover:text-white",
    purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white",
} as const;

// ─── Helper Functions ───────────────────────────────────────────────────────

/**
 * Extracts 1-2 uppercase characters for user initials.
 */
function getInitials(name?: string | null, email?: string | null): string {
    if (name && name.trim()) {
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return parts[0].substring(0, 2).toUpperCase();
    }
    if (email && email.trim()) {
        const clean = email.trim().split("@")[0];
        return clean.substring(0, 2).toUpperCase();
    }
    return "U";
}

/**
 * Formats a raw role string into a human-friendly Title Case name.
 */
function formatRoleName(role?: string | null): string {
    if (!role) return "Operations";
    return role
        .replace(/^ROLE_/i, "")
        .split(/[_\-\s]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ");
}

/**
 * Derives a human-friendly name from an email address when no display name exists.
 */
function deriveNameFromEmail(email?: string | null): string {
    if (!email) return "Authorized User";
    const localPart = email.split("@")[0];
    return localPart
        .split(/[\._\-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(" ");
}

interface LocalUserProfile {
    fullName?: string;
    email?: string;
    role?: string;
    department?: string;
    employeeId?: string;
    avatarUrl?: string;
    organizationName?: string;
    organization?: string;
}

// ─── Subcomponents ─────────────────────────────────────────────────────────

export interface AccountTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    displayName: string;
    initials: string;
    avatarUrl?: string;
    userRole?: string;
    organizationName?: string;
    isVendor?: boolean;
    companyName?: string;
    showLabel?: boolean;
    isOpen?: boolean;
    inSidebar?: boolean;
}

export const AccountTrigger = React.forwardRef<HTMLButtonElement, AccountTriggerProps>(
    (
        {
            displayName,
            initials,
            avatarUrl,
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            userRole,
            organizationName,
            isVendor = false,
            companyName,
            showLabel = false,
            isOpen = false,
            inSidebar = false,
            className,
            ...props
        },
        ref
    ) => {
        return (
            <button
                ref={ref}
                type="button"
                aria-label="User Account Menu"
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className={cn(
                    "group relative flex items-center outline-none transition-all duration-150 select-none cursor-pointer",
                    "focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 rounded-lg",
                    showLabel
                        ? "gap-2.5 pl-1.5 pr-2.5 py-1 rounded-lg border border-transparent hover:border-border/60 hover:bg-muted/60 text-foreground"
                        : "justify-center p-1 rounded-lg hover:bg-muted/60",
                    inSidebar && "w-full h-12 justify-start gap-3 border-0 p-1.5 text-white hover:bg-white/10 hover:border-transparent focus-visible:ring-white focus-visible:ring-offset-0 motion-reduce:transition-none",
                    className
                )}
                {...props}
            >
                <div className="relative shrink-0">
                    <FestivalSlot name="avatar-hat" />
                    <Avatar
                        className={cn(
                            "size-8.5 transition-transform duration-200 group-hover:scale-105 group-active:scale-95 border shadow-2xs",
                            isVendor ? "border-teal-500/40" : "border-border/80"
                        )}
                    >
                        {avatarUrl ? (
                            <AvatarImage
                                src={avatarUrl}
                                alt={displayName}
                                className="object-cover"
                            />
                        ) : null}
                        <AvatarFallback
                            aria-hidden="true"
                            className={cn(
                                "font-semibold text-xs tracking-wider",
                                isVendor
                                    ? "bg-linear-to-br from-teal-600 to-emerald-600 text-white"
                                    : "bg-linear-to-br from-primary/90 to-primary",
                                !isVendor && "text-primary-foreground"
                            )}
                        >
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    {/* Live Online Presence Indicator */}
                    <span
                        className={cn("absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 shadow-xs", inSidebar ? "ring-card" : "ring-background")}
                        aria-hidden="true"
                    />
                </div>

                {showLabel && (
                    <div className={cn("flex-col text-left pr-0.5 min-w-0", inSidebar ? "flex flex-1" : "hidden sm:flex")}>
                        <span className={cn("text-xs font-semibold leading-tight truncate", inSidebar ? "text-white" : "text-foreground max-w-[130px]")}>
                            {displayName}
                        </span>
                        <span
                            className={cn("text-[11px] leading-tight truncate", inSidebar ? "text-white/70" : "text-muted-foreground max-w-[130px]")}
                            title={organizationName || companyName || (isVendor ? "Falcon Tech Resourcing LLC" : "DIEZ")}
                        >
                            {organizationName || companyName || (isVendor ? "Falcon Tech Resourcing LLC" : "DIEZ")}
                        </span>
                    </div>
                )}

                {showLabel && (
                    <ChevronDown
                        className={cn(
                            "size-3.5 transition-transform duration-200 shrink-0",
                            inSidebar ? "-rotate-90 text-white/70" : "text-muted-foreground group-hover:text-foreground",
                            isOpen && !inSidebar && "rotate-180"
                        )}
                        aria-hidden="true"
                    />
                )}
            </button>
        );
    }
);

AccountTrigger.displayName = "AccountTrigger";

export interface AccountHeaderProps {
    displayName: string;
    displayEmail: string;
    userRole: string;
    initials: string;
    avatarUrl?: string;
    isVendor?: boolean;
    isSuper?: boolean;
    companyName?: string;
    department?: string;
    employeeId?: string;
    inSidebar?: boolean;
}

export function AccountHeader({
    displayName,
    displayEmail,
    userRole,
    initials,
    avatarUrl,
    isVendor = false,
    isSuper = false,
    companyName,
    department,
    employeeId,
    inSidebar = false,
}: AccountHeaderProps) {
    const [copied, setCopied] = useState(false);

    const handleCopyEmail = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (!displayEmail) return;
        navigator.clipboard.writeText(displayEmail);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }, [displayEmail]);

    return (
        <div
            className={cn(
                "relative overflow-hidden",
                inSidebar
                    ? "border-b border-border/60 py-4"
                    : "rounded-lg border p-3.5 transition-all duration-200",
                !inSidebar && (isVendor
                    ? "bg-linear-to-br from-teal-500/10 via-emerald-500/5 to-card border-teal-500/25 dark:border-teal-500/30"
                    : isSuper
                        ? "bg-linear-to-br from-amber-500/10 via-primary/5 to-card border-amber-500/25 dark:border-amber-500/30"
                        : "bg-linear-to-br from-primary/10 via-primary/5 to-card border-border/70")
            )}
        >
            {!inSidebar && <div
                className={cn(
                    "absolute -top-10 -right-10 size-28 rounded-full blur-2xl pointer-events-none opacity-40",
                    isVendor
                        ? "bg-teal-500/30"
                        : isSuper
                            ? "bg-amber-500/30"
                            : "bg-primary/25"
                )}
                aria-hidden="true"
            />}

            <div className={cn("relative z-10 flex gap-3", inSidebar ? "items-center" : "items-start")}>
                {/* Real-time User Photo / Avatar */}
                <div className="relative shrink-0">
                    <FestivalSlot name="avatar-hat" />
                    <Avatar
                        className={cn(
                            inSidebar ? "size-11 after:border-0" : "size-12 rounded-full border-2 shadow-sm",
                            !inSidebar && (isVendor
                                ? "border-teal-500/50"
                                : isSuper
                                    ? "border-amber-500/50 ring-2 ring-amber-500/20"
                                    : "border-primary/40 ring-2 ring-primary/15")
                        )}
                    >
                        {avatarUrl ? (
                            <AvatarImage
                                src={avatarUrl}
                                alt={displayName}
                                className="object-cover"
                            />
                        ) : null}
                        <AvatarFallback
                            aria-hidden="true"
                            className={cn(
                                "font-bold text-sm tracking-wider select-none",
                                isVendor
                                    ? "bg-linear-to-br from-teal-600 to-emerald-600 text-white"
                                    : isSuper
                                        ? "bg-linear-to-br from-amber-500 to-amber-700 text-white"
                                        : "bg-linear-to-br from-primary/95 to-primary/80 text-primary-foreground"
                            )}
                        >
                            {initials}
                        </AvatarFallback>
                    </Avatar>

                    {!inSidebar && (
                        <span
                            className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 ring-2 ring-background shadow-xs"
                            title="Active session"
                            aria-hidden="true"
                        />
                    )}
                </div>

                {/* Identity & Metadata Details */}
                <div className={cn("min-w-0 flex-1 pr-1", inSidebar && "flex flex-col items-start")}>
                    <div className={inSidebar ? "contents" : "flex flex-wrap items-center gap-1.5"}>
                        <h3
                            className={cn("text-sm leading-tight truncate text-foreground", inSidebar ? "max-w-full font-semibold" : "max-w-[170px] font-bold")}
                            title={displayName}
                        >
                            {displayName}
                        </h3>

                        {/* Semantic Role Badge */}
                        <span
                            className={cn(
                                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border",
                                inSidebar && "order-last mt-2",
                                isVendor
                                    ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30"
                                    : isSuper
                                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                        : "bg-primary/15 text-primary border-primary/25"
                            )}
                        >
                            {isSuper && <Shield className="size-2.5 shrink-0" aria-hidden="true" />}
                            {userRole}
                        </span>
                    </div>

                    {/* Email with 1-click copy affordance */}
                    {displayEmail && (
                        <button
                            type="button"
                            onClick={handleCopyEmail}
                            title="Click to copy email address"
                            className="group/copy flex items-center gap-1 mt-1 text-xs text-muted-foreground hover:text-foreground transition-colors max-w-full text-left cursor-pointer"
                        >
                            <span className="truncate max-w-[170px]">{displayEmail}</span>
                            {copied ? (
                                <Check className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                            ) : (
                                <Copy className="size-3 opacity-0 group-hover/copy:opacity-80 transition-opacity shrink-0" aria-hidden="true" />
                            )}
                        </button>
                    )}

                    {/* Department or Company Metadata */}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {(companyName || department) && (
                            <span
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground/90 truncate max-w-[180px]"
                                title={companyName || department}
                            >
                                <Building2 className="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
                                {companyName || department}
                            </span>
                        )}

                        {employeeId && (
                            <span
                                className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted/80 text-muted-foreground border border-border/50 shrink-0"
                                title={`Employee ID: ${employeeId}`}
                            >
                                {employeeId}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

interface AccountMenuItemProps {
    icon: LucideIcon;
    title: string;
    subtitle: string;
    onClick: () => void;
    iconTheme?: keyof typeof ICON_THEMES;
    badge?: React.ReactNode;
    showChevron?: boolean;
}

export function AccountMenuItem({
    icon: Icon,
    title,
    subtitle,
    onClick,
    iconTheme = "primary",
    badge,
    showChevron = true,
}: AccountMenuItemProps) {
    return (
        <DropdownMenuItem
            className="group flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 hover:bg-muted/70 focus:bg-muted/80"
            onClick={onClick}
        >
            <div className="flex items-center gap-2.5 min-w-0">
                <div
                    className={cn(
                        "flex items-center justify-center size-7 rounded-lg transition-colors duration-150 shrink-0",
                        ICON_THEMES[iconTheme] || ICON_THEMES.primary
                    )}
                >
                    <Icon data-account-menu-icon="" className="size-3.5" aria-hidden="true" />
                </div>
                <div className="flex flex-col text-left min-w-0">
                    <span data-account-menu-label="" className="text-foreground font-medium truncate">
                        {title}
                    </span>
                    <span data-account-menu-description="" className="text-[11px] text-muted-foreground truncate">{subtitle}</span>
                </div>
            </div>
            {badge ? (
                badge
            ) : showChevron ? (
                <ChevronRight
                    className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all duration-150 shrink-0 ml-2"
                    aria-hidden="true"
                />
            ) : null}
        </DropdownMenuItem>
    );
}

interface AccountLogoutItemProps {
    isLoggingOut: boolean;
    onLogout: () => void;
}

export function AccountLogoutItem({ isLoggingOut, onLogout }: AccountLogoutItemProps) {
    return (
        <DropdownMenuItem
            variant="destructive"
            disabled={isLoggingOut}
            className={cn(
                "group flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150",
                "text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 focus:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
            )}
            onClick={onLogout}
        >
            <div className="flex items-center justify-center size-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white transition-colors duration-150 shrink-0">
                {isLoggingOut ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                    <LogOut data-account-menu-icon="" className="size-3.5" aria-hidden="true" />
                )}
            </div>
            <div className="flex flex-col text-left">
                <span className="font-semibold">
                    {isLoggingOut ? "Signing out..." : "Sign Out"}
                </span>
                <span className="text-[11px] text-rose-500/80 dark:text-rose-400/70">
                    End your current session
                </span>
            </div>
        </DropdownMenuItem>
    );
}

// ─── Main Component ────────────────────────────────────────────────────────

export type AccountDropdownProps = {
    trigger?: React.ReactNode;
    defaultOpen?: boolean;
    align?: "start" | "center" | "end";
    side?: "bottom" | "right" | "top";
    onOpenChange?: (open: boolean) => void;
    onNavigate?: () => void;
    inSidebar?: boolean;
    portal?: "internal" | "vendor";
    showLabel?: boolean;
    organizationName?: string;
};

export function AccountDropdown({
    trigger,
    defaultOpen,
    align = "end",
    side,
    onOpenChange,
    onNavigate,
    inSidebar,
    portal,
    showLabel,
    organizationName: customOrganizationName,
}: AccountDropdownProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const { festival, enabled: festivalEnabled, mode: festivalMode, setMode: setFestivalMode } = useFestival();

    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [open, setOpenState] = useState(defaultOpen || false);
    const setOpen = (nextOpen: boolean) => {
        setOpenState(nextOpen);
        onOpenChange?.(nextOpen);
    };
    const [localProfile, setLocalProfile] = useState<LocalUserProfile | null>(null);

    // Sync reactive updates from localStorage & storage/custom events
    useEffect(() => {
        const readLocalProfile = () => {
            try {
                if (typeof window !== "undefined") {
                    const cached = localStorage.getItem("oms_user_profile");
                    if (cached) {
                        setLocalProfile(JSON.parse(cached));
                    }
                }
            } catch { }
        };

        readLocalProfile();

        const handleSync = () => readLocalProfile();
        window.addEventListener("oms_user_profile_updated", handleSync);
        window.addEventListener("storage", handleSync);
        return () => {
            window.removeEventListener("oms_user_profile_updated", handleSync);
            window.removeEventListener("storage", handleSync);
        };
    }, []);

    const isVendorPortal =
        portal === "vendor" ||
        (portal === undefined && (pathname?.startsWith("/vendor") || user?.userType === "VENDOR"));


    // ── Derived Real Data ───────────────────────────────────────────────────

    const displayName =
        user?.fullName ||
        localProfile?.fullName ||
        (user?.username && user.username.trim()
            ? user.username.charAt(0).toUpperCase() + user.username.slice(1)
            : deriveNameFromEmail(user?.email || localProfile?.email));

    const displayEmail =
        user?.email ||
        localProfile?.email ||
        "";

    const isSuper =
        user?.username?.toLowerCase() === "admin" ||
        user?.roles?.includes("SUPER_ADMIN") ||
        user?.roles?.includes("SUPERADMIN") ||
        Boolean(user?.isSuperAdmin);

    const rawRole = isSuper
        ? "SUPER_ADMIN"
        : user?.roles?.[0] || localProfile?.role || user?.userType || (isVendorPortal ? "Vendor Representative" : "Internal");

    const userRole = isSuper
        ? "Super Administrator"
        : formatRoleName(rawRole);

    const department =
        user?.department ||
        localProfile?.department ||
        (isVendorPortal ? undefined : "Operations Management");

    const companyName = isVendorPortal
        ? user?.department || localProfile?.department || "Falcon Tech Resourcing LLC"
        : undefined;

    const organizationName =
        customOrganizationName ||
        user?.organizationName ||
        (user as unknown as Record<string, unknown>)?.organization as string | undefined ||
        (user as unknown as Record<string, unknown>)?.orgName as string | undefined ||
        localProfile?.organizationName ||
        (localProfile as unknown as Record<string, unknown>)?.organization as string | undefined ||
        (isVendorPortal
            ? companyName || ""
            : "DIEZ");

    const employeeId =
        user?.employeeId ||
        localProfile?.employeeId;

    const initials = getInitials(displayName, displayEmail);

    // ── Realtime Photo Resolution ───────────────────────────────────────────
    // Priority:
    // 1. user.avatarUrl (live session from login or JWT)
    // 2. localProfile.avatarUrl (updated via My Profile page)
    // 3. Realtime API photo endpoint if employeeId/userId exists
    const candidateId = user?.employeeId || user?.userId;
    const realtimePhoto =
        (user?.avatarUrl && user.avatarUrl.trim()) ||
        (localProfile?.avatarUrl && localProfile.avatarUrl.trim()) ||
        (candidateId && candidateId.length > 3 ? `/api/workforce/employees/${candidateId}/photo?size=256` : undefined);


    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            await logout();
            router.push("/login");
        } catch (error) {
            console.error("Logout failed, enforcing local cleanup:", error);
            if (typeof window !== "undefined") {
                document.cookie =
                    "oms_access_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                document.cookie =
                    "oms_refresh_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                try {
                    localStorage.removeItem("oms_demo_persona");
                    localStorage.removeItem("oms_user_profile");
                } catch { }
                window.location.href = "/login";
            }
        } finally {
            setIsLoggingOut(false);
            setOpen(false);
        }
    };

    const handleNavigate = (path: string) => {
        setOpen(false);
        onNavigate?.();
        router.push(path);
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                {trigger || (
                    <AccountTrigger
                        displayName={displayName}
                        initials={initials}
                        avatarUrl={realtimePhoto}
                        userRole={userRole}
                        organizationName={organizationName}
                        isVendor={isVendorPortal}
                        companyName={companyName}
                        showLabel={showLabel}
                        isOpen={open}
                        inSidebar={inSidebar}
                    />
                )}
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align={align}
                side={side}
                sideOffset={inSidebar && side === "right" ? 24 : 8}
                collisionPadding={inSidebar ? 8 : undefined}
                className={cn(
                    "border border-border/80 rounded-xl",
                    inSidebar
                        ? "w-64 max-w-[calc(100vw-16px)] bg-popover px-4 py-0 shadow-xl motion-reduce:animate-none [&_[role=menuitem]]:min-h-12 [&_[role=menuitem]]:px-3 [&_[role=menuitem]]:text-sm [&_[data-account-menu-icon]]:size-5 [&_[data-account-menu-label]]:whitespace-normal [&_[data-account-menu-description]]:sr-only"
                        : "w-84 sm:w-88 p-1.5 bg-popover/95 backdrop-blur-md shadow-2xl origin-top-right transition-all duration-200 ease-out"
                )}
            >
                {/* ── User Header Card with Real Data & Realtime Photo ── */}
                <AccountHeader
                    displayName={displayName}
                    displayEmail={displayEmail}
                    userRole={userRole}
                    initials={initials}
                    avatarUrl={realtimePhoto}
                    isVendor={isVendorPortal}
                    isSuper={isSuper}
                    companyName={companyName}
                    department={department}
                    employeeId={employeeId}
                    inSidebar={inSidebar}
                />

                <div className="h-1.5" aria-hidden="true" />

                {isVendorPortal ? (
                    /* ── Main Navigation Group for Vendor Portal ── */
                    <DropdownMenuGroup className="space-y-0.5">
                        <AccountMenuItem
                            icon={Building2}
                            title="Organization Profile"
                            subtitle="Company registration & contacts"
                            iconTheme="primary"
                            onClick={() => handleNavigate("/vendor/account/company")}
                        />

                        <AccountMenuItem
                            icon={ShieldCheck}
                            title="Compliance Documents"
                            subtitle="Trade licence, insurance & certs"
                            iconTheme="emerald"
                            onClick={() => handleNavigate("/vendor/account/documents")}
                        />

                        <AccountMenuItem
                            icon={HelpCircle}
                            title="Procurement Support"
                            subtitle="Helpdesk & operations inquiry"
                            iconTheme="purple"
                            onClick={() => handleNavigate("/vendor/help")}
                        />

                    </DropdownMenuGroup>
                ) : (
                    /* ── Main Navigation Group for Internal Portal ── */
                    <>
                        <DropdownMenuGroup className={inSidebar ? "space-y-1" : "space-y-0.5"}>
                            <AccountMenuItem
                                icon={UserRound}
                                title="My profile"
                                subtitle="Personal details & settings"
                                iconTheme="primary"
                                onClick={() => handleNavigate("/app/me/security")}
                            />

                            <AccountMenuItem
                                icon={ShieldCheck}
                                title="Active sessions"
                                subtitle="Manage login devices"
                                iconTheme="emerald"
                                onClick={() => handleNavigate("/app/me/security?tab=sessions")}
                            />


                        </DropdownMenuGroup>

                        {festivalEnabled && (
                            <>
                                <DropdownMenuSeparator className="my-1.5 bg-border/60" />
                                <div className="px-2.5 py-1.5" role="group" aria-label="Festive decorations">
                                    <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                                        Festive decorations
                                    </p>
                                    <div className="grid grid-cols-3 gap-1">
                                        {(["on", "calm", "off"] as FestivalMode[]).map((option) => {
                                            const active = festivalMode === option;
                                            const label = option === "on" ? "On" : option === "calm" ? "Calm" : "Off";
                                            return (
                                                <button
                                                    key={option}
                                                    type="button"
                                                    aria-pressed={active}
                                                    onClick={() => setFestivalMode(option)}
                                                    className={cn(
                                                        "h-8 rounded-md border text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                                        active
                                                            ? "border-primary bg-primary text-primary-foreground"
                                                            : "border-border bg-card text-foreground hover:bg-muted",
                                                    )}
                                                >
                                                    {label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                {/* Temporary Jan 1 test trigger (remove after New Year QA) */}
                                {festival?.code === "NEW_YEAR" && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            window.dispatchEvent(new CustomEvent("oms:test-jan1-new-year"));
                                        }}
                                        className="mx-2.5 mb-1.5 flex w-[calc(100%-1.25rem)] items-center justify-center gap-1.5 rounded-md border border-dashed border-primary/50 bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                    >
                                        <Sparkles className="size-3.5" aria-hidden="true" />
                                        Test Jan 1 New Year
                                    </button>
                                )}
                            </>
                        )}
                    </>
                )}

                <DropdownMenuSeparator className="my-1.5 bg-border/60" />

                {/* ── Sign Out Action ── */}
                <AccountLogoutItem
                    isLoggingOut={isLoggingOut}
                    onLogout={handleLogout}
                />
                {inSidebar && <div className="h-2" aria-hidden="true" />}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export { AccountDropdown as AccountPopover };
export default AccountDropdown;
