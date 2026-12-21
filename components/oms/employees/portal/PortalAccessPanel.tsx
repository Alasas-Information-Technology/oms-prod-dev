"use client";

import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePermission } from "@/hooks/usePermission";
import {
  changeWorkEmail,
  correctEmployeeCode,
  disablePortalAccess,
  enablePortalAccess,
  getPortalAccess,
  sendPortalInvitation,
  type PortalAccess,
} from "@/lib/api/employees";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  Shield,
  Slash,
  UserCheck,
  UserX,
} from "lucide-react";
import React, { useEffect, useState } from "react";

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Never";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Dubai",
    }).format(new Date(value));
  } catch {
    return value;
  }
};

const statusMeta: Record<
  string,
  {
    label: string;
    description: string;
    icon: typeof Clock;
    dot: string;
    color: string;
    bg: string;
    border: string;
  }
> = {
  NOT_ACTIVATED: {
    label: "Not activated",
    description: "An account exists but the employee has not activated portal access yet.",
    icon: Clock,
    dot: "bg-muted-foreground",
    color: "text-foreground",
    bg: "bg-muted/60",
    border: "border-border",
  },
  INVITED: {
    label: "Invited",
    description: "An invitation email has been sent and is awaiting activation.",
    icon: Mail,
    dot: "bg-accent",
    color: "text-accent-dark dark:text-accent",
    bg: "bg-accent/10",
    border: "border-accent/30",
  },
  ACTIVE: {
    label: "Active",
    description: "The employee can sign in to the self-service portal.",
    icon: CheckCircle2,
    dot: "bg-emerald-500",
    color: "text-emerald-800 dark:text-emerald-300",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  LOCKED: {
    label: "Locked",
    description: "Sign-in is temporarily locked due to security policies or failed attempts.",
    icon: Lock,
    dot: "bg-amber-500",
    color: "text-amber-800 dark:text-amber-300",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  DISABLED: {
    label: "Disabled",
    description: "Portal access is disabled and active sessions have been terminated.",
    icon: Slash,
    dot: "bg-destructive",
    color: "text-destructive",
    bg: "bg-destructive/10",
    border: "border-destructive/30",
  },
  INVITATION_FAILED: {
    label: "Invitation failed",
    description: "The last invitation email could not be delivered. Retry sending it.",
    icon: AlertTriangle,
    dot: "bg-destructive",
    color: "text-destructive",
    bg: "bg-destructive/10",
    border: "border-destructive/30",
  },
  NO_LOGIN_NEEDS_WORK_EMAIL: {
    label: "Work email needed",
    description: "Add a valid work email before portal login can be provisioned.",
    icon: HelpCircle,
    dot: "bg-amber-500",
    color: "text-amber-800 dark:text-amber-300",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
};

export function PortalAccessPanel({
  employeeId,
  compact = false,
  onChanged,
}: {
  employeeId: string;
  compact?: boolean;
  onChanged?: () => void;
}) {
  const { user, can } = usePermission();
  const isAdmin = user?.roles?.includes("SYSTEM_ADMIN") ?? false;

  const [state, setState] = useState<PortalAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Dialog states
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableReason, setDisableReason] = useState("");

  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [changeEmailReason, setChangeEmailReason] = useState("");

  const [correctCodeOpen, setCorrectCodeOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [correctCodeReason, setCorrectCodeReason] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);

  const fetchStatus = () => {
    setLoading(true);
    getPortalAccess(employeeId)
      .then((r) => {
        setState(r);
        setError("");
      })
      .catch((err) => {
        setError(
          err?.message || "Portal access is unavailable or you do not have permission."
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStatus();
  }, [employeeId]);

  // Actions
  async function handleSendInvite() {
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await sendPortalInvitation(employeeId, state?.status === "INVITED");
      setState(res.portalAccess);
      setSuccessMsg(
        state?.status === "INVITED"
          ? "Invitation resent successfully."
          : "Invitation sent successfully."
      );
    } catch (err: any) {
      setError(err?.message || "Could not send the invitation. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisableSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!disableReason.trim()) return;
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await disablePortalAccess(employeeId, disableReason.trim());
      setState(res.portalAccess);
      setDisableOpen(false);
      setDisableReason("");
      setSuccessMsg("Account disabled successfully.");
    } catch (err: any) {
      setError(err?.message || "Could not disable portal access.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEnableSubmit() {
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await enablePortalAccess(employeeId, "Reactivation via Portal Access sheet");
      setState(res.portalAccess);
      setSuccessMsg("Account enabled successfully.");
    } catch (err: any) {
      setError(err?.message || "Could not enable portal access.");
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newEmail.trim() || !changeEmailReason.trim()) return;
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await changeWorkEmail(employeeId, newEmail.trim(), changeEmailReason.trim());
      setState(res.portalAccess);
      setChangeEmailOpen(false);
      setNewEmail("");
      setChangeEmailReason("");
      setSuccessMsg(res.message || "Verification email sent to new work email.");
    } catch (err: any) {
      setError(err?.message || "Could not start email change verification.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCorrectCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode.trim() || !correctCodeReason.trim()) return;
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await correctEmployeeCode(employeeId, newCode.trim(), correctCodeReason.trim());
      setState(res.portalAccess);
      setCorrectCodeOpen(false);
      setNewCode("");
      setCorrectCodeReason("");
      setSuccessMsg(res.message || "Employee code corrected successfully.");
      onChanged?.();
    } catch (err: any) {
      setError(err?.message || "Could not correct employee code.");
    } finally {
      setBusy(false);
    }
  }

  const meta = statusMeta[state?.status || "NOT_ACTIVATED"] || statusMeta.NOT_ACTIVATED;
  const StatusIcon = meta.icon;

  const content = (
    <div className="space-y-5" data-testid="portal-access-sheet">
      {/* Hero status banner */}
      <div
        className={`rounded-2xl border p-4 ${meta.bg} ${meta.border}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-card/85 border ${meta.border}`}>
              <StatusIcon className={`size-4.5 ${meta.color}`} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                Account status
              </p>
              <p
                data-testid="portal-access-status"
                className={`text-base font-bold leading-snug ${meta.color}`}
              >
                {meta.label}
              </p>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {meta.description}
              </p>
            </div>
          </div>
          {state?.status && (
            <span
              className={`shrink-0 rounded-full border bg-card/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold ${meta.border} ${meta.color}`}
            >
              {state.status}
            </span>
          )}
        </div>
      </div>

      {/* Account Info Details */}
      {state && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Sign-in name</span>
            <span
              data-testid="portal-access-username"
              className="mt-1 block truncate font-mono text-foreground font-semibold"
            >
              {state.username || state.workEmail || "—"}
            </span>
          </div>
          <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Work email</span>
            <span
              data-testid="portal-access-work-email"
              className="mt-1 block truncate font-mono text-foreground font-semibold"
            >
              {state.workEmail || "—"}
            </span>
          </div>
          <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Last sign-in</span>
            <span
              data-testid="portal-access-last-signin"
              className="mt-1 block text-foreground font-semibold tabular-nums"
            >
              {formatDate(state.lastSignInAt)}
            </span>
          </div>
          <div className="rounded-xl border border-border/80 bg-muted/35 p-3">
            <span className="text-[11px] text-muted-foreground font-medium block">Invitation expiry</span>
            <span
              data-testid="portal-access-invitation-expiry"
              className={`mt-1 block font-semibold tabular-nums ${
                state.invitationExpired ? "text-destructive" : "text-foreground"
              }`}
            >
              {state.invitationExpiresAt
                ? `${formatDate(state.invitationExpiresAt)}${state.invitationExpired ? " (Expired)" : ""}`
                : "None"}
            </span>
          </div>
        </div>
      )}

      {/* Disabled reason */}
      {state?.disabledReason && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
          <span className="font-semibold block mb-0.5">Disabled reason</span>
          <p className="text-foreground/90 leading-relaxed">{state.disabledReason}</p>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs font-medium text-destructive">
          {error}
        </div>
      )}
      {successMsg && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* Grouped Actions */}
      <div className="space-y-3 border-t border-border pt-4">
        {/* Primary access / invitation action */}
        {(
          (can("USER.INVITE") && state?.hasLogin &&
            ["NOT_ACTIVATED", "INVITED", "INVITATION_FAILED"].includes(state.status)) ||
          (can("USER.REACTIVATE") && state?.hasLogin && state.status === "DISABLED")
        ) && (
          <div className="flex flex-wrap items-center gap-2">
            {can("USER.INVITE") && state?.hasLogin &&
              ["NOT_ACTIVATED", "INVITED", "INVITATION_FAILED"].includes(state.status) && (
                <Button
                  variant="default"
                  size="sm"
                  disabled={busy || state.deliveryPending}
                  onClick={handleSendInvite}
                  data-testid="portal-action-send-invite"
                  className="w-full justify-center gap-1.5"
                >
                  <Mail className="size-4" aria-hidden="true" />
                  {busy
                    ? "Sending…"
                    : state.status === "INVITATION_FAILED"
                      ? "Retry invitation"
                      : state.status === "INVITED"
                        ? "Resend invitation"
                        : "Send invitation"}
                </Button>
              )}

            {can("USER.REACTIVATE") && state?.hasLogin && state.status === "DISABLED" && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={handleEnableSubmit}
                data-testid="portal-action-enable"
                className="w-full justify-center gap-1.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20"
              >
                <UserCheck className="size-4" aria-hidden="true" />
                Enable login
              </Button>
            )}
          </div>
        )}

        {/* Account updates */}
        {can("EMPLOYEE_UPDATE") && state?.hasLogin && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Work email & sign-in</p>
              <p className="text-[11px] text-muted-foreground">
                Requires email verification before taking effect.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                setNewEmail(state.workEmail || "");
                setChangeEmailOpen(true);
              }}
              data-testid="portal-action-change-email"
              className="shrink-0 gap-1.5"
            >
              <Edit className="size-3.5" aria-hidden="true" />
              Change work email
            </Button>
          </div>
        )}

        {/* Administrator section */}
        {isAdmin && state?.hasLogin && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/8 p-3.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Employee code</p>
              <p className="text-[11px] text-muted-foreground">
                Admin-only audited correction across identity tables.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                setNewCode(state.employeeCode || "");
                setCorrectCodeOpen(true);
              }}
              data-testid="portal-action-correct-code"
              className="shrink-0 gap-1.5 border-accent/40 text-accent-dark dark:text-accent hover:bg-accent/15"
            >
              <Shield className="size-3.5" aria-hidden="true" />
              Correct employee code
            </Button>
          </div>
        )}

        {/* Danger zone */}
        {can("USER.DEACTIVATE") && state?.hasLogin &&
          state.status !== "DISABLED" &&
          state.status !== "NO_LOGIN_NEEDS_WORK_EMAIL" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/8 p-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-destructive">Revoke portal access</p>
                <p className="text-[11px] text-muted-foreground">
                  Immediately ends active sessions with an audited reason.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => setDisableOpen(true)}
                data-testid="portal-action-disable"
                className="shrink-0 gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/15"
              >
                <UserX className="size-3.5" aria-hidden="true" />
                Disable login
              </Button>
            </div>
          )}
      </div>

      {/* Disable Modal Dialog */}
      <AlertDialog open={disableOpen} onOpenChange={setDisableOpen}>
        <AlertDialogContent data-testid="disable-login-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Disable Portal Access</AlertDialogTitle>
            <AlertDialogDescription>
              Disabling portal access will immediately terminate all active sessions and prevent the employee from signing in. An audited reason is required.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form onSubmit={handleDisableSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="disable-reason-input" className="text-xs font-semibold text-foreground">
                Reason for disabling <span className="text-destructive">*</span>
              </label>
              <textarea
                id="disable-reason-input"
                data-testid="disable-reason-input"
                required
                value={disableReason}
                onChange={(e) => setDisableReason(e.target.value)}
                placeholder="e.g. Leave of absence, contract suspension, or security concern"
                rows={3}
                className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-destructive/40"
              />
            </div>
            <AlertDialogFooter>
              <Button data-confirm-cancel="" type="button" variant="outline" size="sm" onClick={() => setDisableOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={busy || !disableReason.trim()}
                data-testid="confirm-disable-btn"
              >
                {busy ? "Disabling…" : "Confirm Disable"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      {/* Change Work Email Dialog */}
      <Dialog open={changeEmailOpen} onOpenChange={setChangeEmailOpen}>
        <DialogContent data-testid="change-email-dialog">
          <DialogHeader>
            <DialogTitle>Change Work Email & Sign-in Name</DialogTitle>
            <DialogDescription>
              A verification link will be mailed to the new work email address. The sign-in name and employee contact record will only update once verified.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangeEmailSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-work-email-input" className="text-xs font-semibold text-foreground">
                New work email <span className="text-destructive">*</span>
              </label>
              <input
                id="new-work-email-input"
                data-testid="new-work-email-input"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new.name@diez.ae"
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="change-email-reason-input" className="text-xs font-semibold text-foreground">
                Reason for change <span className="text-destructive">*</span>
              </label>
              <input
                id="change-email-reason-input"
                data-testid="change-email-reason-input"
                type="text"
                required
                value={changeEmailReason}
                onChange={(e) => setChangeEmailReason(e.target.value)}
                placeholder="e.g. Legal name update or email re-assignment"
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setChangeEmailOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busy || !newEmail.trim() || !changeEmailReason.trim()}
                data-testid="confirm-change-email-btn"
              >
                {busy ? "Sending verification…" : "Start Verification"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Correct Employee Code Dialog (System Admin Only) */}
      <Dialog open={correctCodeOpen} onOpenChange={setCorrectCodeOpen}>
        <DialogContent data-testid="correct-code-dialog">
          <DialogHeader>
            <DialogTitle>Correct Employee Code (Admin Only)</DialogTitle>
            <DialogDescription>
              Corrects the employee code across the master employee record and the identity table. Requires an audited reason.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCorrectCodeSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="correct-code-input" className="text-xs font-semibold text-foreground">
                Corrected employee code <span className="text-destructive">*</span>
              </label>
              <input
                id="correct-code-input"
                data-testid="correct-code-input"
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g. EMP-0042"
                className="h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-xs uppercase text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent/40"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="correct-code-reason-input" className="text-xs font-semibold text-foreground">
                Correction reason <span className="text-destructive">*</span>
              </label>
              <input
                id="correct-code-reason-input"
                data-testid="correct-code-reason-input"
                type="text"
                required
                value={correctCodeReason}
                onChange={(e) => setCorrectCodeReason(e.target.value)}
                placeholder="e.g. Data entry error correction"
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent/40"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCorrectCodeOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busy || !newCode.trim() || !correctCodeReason.trim()}
                data-testid="confirm-correct-code-btn"
                className="bg-accent text-accent-foreground hover:bg-accent-dark"
              >
                {busy ? "Updating…" : "Apply Correction"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );

  return (
    <section
      className="rounded-2xl border border-border/80 bg-card px-4 py-3.5"
      aria-label="Portal access panel"
      data-testid="portal-access-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-dark dark:bg-accent/20 dark:text-accent">
            <KeyRound className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-foreground leading-tight">Portal access</h3>
            {compact && state && (
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                {statusMeta[state.status]?.label || state.status}
              </span>
            )}
          </div>
        </div>
        {compact && <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              data-testid="open-portal-access-sheet-btn"
              className="rounded-xl text-xs font-semibold"
            >
              Manage access
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:max-w-lg p-6 overflow-y-auto">
            <SheetHeader className="mb-5 border-b border-border pb-4 pe-10">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-dark dark:bg-accent/20 dark:text-accent">
                  <KeyRound className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <SheetTitle className="font-display text-lg">Portal Access & Sign-in</SheetTitle>
                  <SheetDescription className="text-xs">
                    Manage login credentials, invitations, and identity state.
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>
            {content}
          </SheetContent>
        </Sheet>}
      </div>

      {!compact && content}
    </section>
  );
}
