"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Check,
  Copy,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  RotateCcw,
  Shield,
  ShieldCheck,
  Store,
  UserCog,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RoleChip } from "@/components/users/RoleChip";
import { UserStatusBadge, computeUserStatus } from "@/components/users/UserStatusBadge";
import { UserDetailDto } from "@/lib/types/authorization.types";
import { cn } from "@/components/ui/utils";


import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { usePermission } from "@/hooks/usePermission";

type TabKey = "overview" | "roles" | "access" | "permissions" | "delegations" | "activity";

export interface UserProfileCardProps {
  user: UserDetailDto;
  activeTab: TabKey;
  onTabChange: (tab: string) => void;
  counts: {
    roles: number;
    access: number;
    permissions: number;
    delegations: number;
    sessions: number;
  };
  primaryRoleCode?: string;
  onDeactivate: () => void;
  onResetPassword: () => void;
  onForceChangePassword?: () => void;
  onSignOutAll: () => void;
}

export function UserProfileCard({
  user,
  activeTab,
  onTabChange,
  counts,
  primaryRoleCode,
  onDeactivate,
  onResetPassword,
  onForceChangePassword,
  onSignOutAll,
}: UserProfileCardProps) {
  const { can } = usePermission();
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  // Confirm Modals state for destructive/significant actions
  const [showDeactivateConfirm, setShowDeactivateConfirm] = React.useState(false);
  const [showResetPasswordConfirm, setShowResetPasswordConfirm] = React.useState(false);
  const [showSignOutAllConfirm, setShowSignOutAllConfirm] = React.useState(false);

  const navRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const linkedEmployeeId = user.linkedEmployeeId || user.employeeId || null;
  const displayName =
    user.linkedEmployeeName ||
    user.profile?.displayName ||
    `${user.profile?.firstName || ""} ${user.profile?.lastName || ""}`.trim() ||
    user.username;

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || user.username.substring(0, 2).toUpperCase();

  const photoUrl = linkedEmployeeId
    ? `/api/workforce/employees/${encodeURIComponent(linkedEmployeeId)}/photo?size=128${
        user.linkedEmployeePhotoVersion
          ? `&v=${encodeURIComponent(user.linkedEmployeePhotoVersion)}`
          : ""
      }`
    : null;

  const userStatus = computeUserStatus(user);
  const canResetPassword = can("USER.RESET_PASSWORD");
  const canForceChangePassword = can("USER.FORCE_PASSWORD_CHANGE");
  const canRevokeSessions = can("USER.UPDATE") || can("USER.DEACTIVATE");
  const isVendor = user.userType === "VENDOR";
  const vendorId = user.profile?.vendorId || null;

  const copyTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const copyToClipboard = async (text: string, fieldName: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  };

  let topAccentClass = "bg-muted/60 border-b border-border/60";
  let statusDotClass = "bg-zinc-400 border-card";
  if (userStatus === "ACTIVE") {
    topAccentClass = "bg-emerald-500/8 dark:bg-emerald-500/12 border-b border-emerald-500/15";
    statusDotClass = "bg-emerald-500 border-card";
  } else if (userStatus === "INVITED") {
    topAccentClass = "bg-sky-500/8 dark:bg-sky-500/12 border-b border-sky-500/15";
    statusDotClass = "bg-sky-500 border-card";
  } else if (userStatus === "LOCKED") {
    topAccentClass = "bg-rose-500/10 dark:bg-rose-500/15 border-b border-rose-500/20";
    statusDotClass = "bg-rose-500 border-card";
  }

  const navItems = [
    { key: "overview", label: "Overview", icon: LayoutDashboard, count: undefined },
    ...(isVendor
      ? []
      : [
          { key: "roles", label: "Roles", icon: Shield, count: counts.roles },
          { key: "access", label: "Access", icon: Building2, count: counts.access },
        ]),
    { key: "permissions", label: "Permissions", icon: ShieldCheck, count: counts.permissions },
    { key: "delegations", label: "Standing in", icon: UserCog, count: counts.delegations },
    { key: "activity", label: "Activity", icon: Activity, count: undefined },
  ];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIndex = (index + 1) % navItems.length;
      e.preventDefault();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIndex = (index - 1 + navItems.length) % navItems.length;
      e.preventDefault();
    } else if (e.key === "Home") {
      nextIndex = 0;
      e.preventDefault();
    } else if (e.key === "End") {
      nextIndex = navItems.length - 1;
      e.preventDefault();
    }

    if (nextIndex !== index) {
      navRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <>
      <div className="rounded-xl border border-border/70 bg-card shadow-xs flex flex-col sticky top-[64px] min-[1100px]:top-6 z-20 overflow-hidden max-h-[calc(100vh-64px)] min-[1100px]:max-h-none overflow-y-auto min-[1100px]:overflow-visible hide-scrollbar">
        {/* Responsive Wrap: Desktop is vertical, Mobile is horizontal */}
        <div className="flex flex-col min-[1100px]:block">

          {/* Top Section: Restrained Tinted Accent Strip & Avatar (No Gradient) */}
          <div className="relative">
            <div className={cn("h-20 w-full", topAccentClass)} />

            {/* Avatar overlapping accent strip */}
            <div className="absolute top-8 inset-x-0 flex justify-center">
              <div className="relative">
                <Avatar className="size-22 border-4 border-card bg-card shadow-sm ring-1 ring-border/50">
                  {photoUrl && (
                    <AvatarImage src={photoUrl} alt={displayName} className="object-cover" />
                  )}
                  <AvatarFallback className="text-2xl font-bold bg-secondary/12 text-secondary font-display">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span
                  className={cn("absolute bottom-0.5 right-0.5 size-4 rounded-full border-2 shadow-xs", statusDotClass)}
                  title={userStatus}
                />
              </div>
            </div>
          </div>

          {/* Identity & Status */}
          <div className="pt-14 pb-5 px-5 text-center border-b border-border/50 min-w-0">
            <h1 className="text-[19px] font-semibold font-display text-foreground tracking-tight leading-snug break-words" dir="auto">
              {displayName}
            </h1>

            {/* Employee Code / Username Pill Row */}
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground min-w-0">
              {(user.linkedEmployeeCode || user.profile?.employeeId) && (
                <span className="inline-flex items-center rounded-md bg-muted/70 border border-border/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground/85 max-w-full truncate">
                  {user.linkedEmployeeCode || user.profile?.employeeId}
                </span>
              )}
              <span className="truncate max-w-[180px]" title={`@${user.username}`}>@{user.username}</span>
            </div>

            {/* Title & Dept */}
            {(user.profile?.jobTitle || user.profile?.departmentName) && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground min-w-0">
                {user.profile?.jobTitle && (
                  <span className="truncate max-w-[180px]" dir="auto" title={user.profile.jobTitle}>
                    {user.profile.jobTitle}
                  </span>
                )}
                {user.profile?.jobTitle && user.profile?.departmentName && <span aria-hidden="true">·</span>}
                {user.profile?.departmentName && (
                  <span className="truncate max-w-[160px]" dir="auto" title={user.profile.departmentName}>
                    {user.profile.departmentName}
                  </span>
                )}
              </div>
            )}

            {/* Status & User Type Badges */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <UserStatusBadge user={user} />
              {isVendor && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60 px-2.5 py-0.5 text-xs font-medium">
                  <Store className="size-3" />
                  Vendor
                </span>
              )}
            </div>
          </div>

          {/* Navigation & Key Facts */}
          <div className="flex flex-col-reverse min-[1100px]:flex-col">

            {/* Vertical Nav */}
            <nav
              className="flex min-[1100px]:flex-col overflow-x-auto min-[1100px]:overflow-x-visible hide-scrollbar p-2 gap-0.5 border-b border-border/50 min-[1100px]:border-b-0"
              role="tablist"
              aria-label="User profile sections"
            >
              {navItems.map((item, index) => {
                const isActiveTab = activeTab === item.key;
                const Icon = item.icon;

                return (
                  <button
                    key={item.key}
                    ref={(el) => { navRefs.current[index] = el; }}
                    role="tab"
                    aria-selected={isActiveTab}
                    tabIndex={isActiveTab ? 0 : -1}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onClick={() => onTabChange(item.key)}
                    className={cn(
                      "group relative flex items-center justify-between min-[1100px]:w-full h-9.5 px-3 rounded-lg whitespace-nowrap text-sm transition-colors cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActiveTab
                        ? "text-secondary bg-secondary/10 border-secondary/20 font-semibold"
                        : "text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/60 font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={cn(
                          "size-4 shrink-0 transition-colors",
                          isActiveTab ? "text-secondary" : "text-muted-foreground/80 group-hover:text-foreground"
                        )}
                      />
                      <span>{item.label}</span>
                    </span>

                    {item.count !== undefined && item.count > 0 && (
                      <span
                        className={cn(
                          "ml-3 tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md",
                          isActiveTab
                            ? "bg-secondary/15 text-secondary"
                            : "bg-muted/70 text-muted-foreground"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Key Facts */}
            <div className="hidden min-[1100px]:block px-5 py-4 border-t border-border/50 space-y-3.5">
              <div className="flex items-start justify-between gap-2 group">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Mail className="size-3" />
                    Email
                  </div>
                  <div className="text-sm text-foreground font-medium truncate" title={user.email}>
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(user.email, "email")}
                  className="mt-4 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={copiedField === "email" ? "Copied" : "Copy email"}
                  aria-label={copiedField === "email" ? "Email address copied" : "Copy email address"}
                >
                  {copiedField === "email" ? (
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
                <span className="sr-only" aria-live="polite">
                  {copiedField === "email" ? "Email address copied to clipboard" : ""}
                </span>
              </div>

              {isVendor && vendorId && (
                <div className="space-y-1">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Store className="size-3" />
                    Vendor
                  </div>
                  <Link
                    href={`/app/vendors/${encodeURIComponent(vendorId)}?tab=users`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline truncate max-w-full"
                  >
                    <span className="truncate">{user.vendorName || "View vendor"}</span>
                    {user.vendorCode && (
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                        {user.vendorCode}
                      </span>
                    )}
                  </Link>
                </div>
              )}

              {user.profile?.departmentName && (
                <div className="space-y-0.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Building2 className="size-3" />
                    Department
                  </div>
                  <div className="text-sm text-foreground font-medium truncate">
                    {user.profile.departmentName}
                  </div>
                </div>
              )}

              {!isVendor && (
                <div className="space-y-0.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Users className="size-3" />
                    Active sessions
                  </div>
                  <div className="text-sm text-foreground font-medium tabular-nums">
                    {counts.sessions} {counts.sessions === 1 ? "device" : "devices"}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Role Chips - Desktop Only */}
          {!isVendor && (
            <div className="hidden min-[1100px]:block px-5 py-4 border-t border-border/50">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2.5">
                Primary Role
              </div>
              <div className="flex flex-wrap gap-1.5">
                {counts.roles > 0 && primaryRoleCode ? (
                  <>
                    <RoleChip roleCode={primaryRoleCode} />
                    {counts.roles > 1 && (
                      <span className="text-xs text-muted-foreground bg-muted/70 border border-border/60 px-2 py-0.5 rounded-md flex items-center justify-center font-medium tabular-nums">
                        +{counts.roles - 1}
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 px-2.5 py-1 rounded-md">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    <span>No roles assigned yet</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Security Actions - Responsive (stacked on desktop, compact wrap on mobile/tablet) */}
          {(canResetPassword || canForceChangePassword || canRevokeSessions) && (
            <div className="flex flex-wrap min-[1100px]:flex-col gap-1 p-3 border-t border-border/50 bg-muted/15">
              <div className="w-full px-2 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                Security Actions
              </div>
              {canResetPassword && (
                <Button
                  variant="ghost"
                  className="min-[1100px]:w-full h-9 text-sm font-medium text-foreground hover:bg-muted/80 justify-start gap-2 rounded-lg cursor-pointer"
                  onClick={() => setShowResetPasswordConfirm(true)}
                >
                  <RotateCcw className="size-4 text-muted-foreground shrink-0" />
                  Reset password
                </Button>
              )}
              {canForceChangePassword && (
                <Button
                  variant="ghost"
                  className="min-[1100px]:w-full h-9 text-sm font-medium text-foreground hover:bg-muted/80 justify-start gap-2 rounded-lg cursor-pointer"
                  onClick={() => onForceChangePassword?.()}
                >
                  <KeyRound className="size-4 text-muted-foreground shrink-0" />
                  Force change password
                </Button>
              )}
              {canRevokeSessions && (
                <Button
                  variant="ghost"
                  className="min-[1100px]:w-full h-9 min-[1100px]:mt-1 text-sm font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 justify-between gap-2 rounded-lg cursor-pointer"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowSignOutAllConfirm(true);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <LogOut className="size-4 shrink-0" />
                    Sign out everywhere
                  </span>
                  {counts.sessions > 0 && (
                    <span className="text-[11px] font-semibold tabular-nums text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-900/50 px-1.5 py-0.5 rounded-md">
                      {counts.sessions}
                    </span>
                  )}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <AlertDialog open={showDeactivateConfirm} onOpenChange={setShowDeactivateConfirm}>
        <AlertDialogContent className="rounded-md border-border/70 shadow-xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-semibold tracking-tight text-xl">
              Turn off access?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed text-muted-foreground/80">
              This will immediately revoke all active sessions for{" "}
              <span className="font-semibold text-foreground/80">{displayName}</span>.
              They will not be able to sign in until reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 sm:space-x-3">
            <AlertDialogCancel className="border-border/50 font-medium">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 font-semibold cursor-pointer"
              onClick={() => onDeactivate()}
            >
              Turn off access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showResetPasswordConfirm} onOpenChange={setShowResetPasswordConfirm}>
        <AlertDialogContent className="rounded-md border-border/70 shadow-xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-semibold tracking-tight text-xl">
              Send password reset?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed text-muted-foreground/80">
              A password reset link will be sent to{" "}
              <span className="font-semibold text-foreground/80">{user.email}</span>.
              The link expires in 24 hours.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 sm:space-x-3">
            <AlertDialogCancel className="border-border/50 font-medium">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="font-semibold cursor-pointer"
              onClick={() => onResetPassword()}
            >
              Send link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showSignOutAllConfirm} onOpenChange={setShowSignOutAllConfirm}>
        <AlertDialogContent className="rounded-md border-border/70 shadow-xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-semibold tracking-tight text-xl">
              Sign out everywhere?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed text-muted-foreground/80">
              This will immediately invalidate all {counts.sessions} active session(s) for{" "}
              <span className="font-semibold text-foreground/80">{displayName}</span>.
              They will need to sign in again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 sm:space-x-3">
            <AlertDialogCancel className="border-border/50 font-medium">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shadow-xs"
              onClick={() => onSignOutAll()}
            >
              Sign out all sessions
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
