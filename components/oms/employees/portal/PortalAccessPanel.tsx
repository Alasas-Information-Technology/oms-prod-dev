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
  { label: string; icon: typeof Clock; color: string; bg: string; border: string }
> = {
  NOT_ACTIVATED: {
    label: "Not activated",
    icon: Clock,
    color: "text-slate-700",
    bg: "bg-slate-100",
    border: "border-slate-300",
  },
  INVITED: {
    label: "Invited",
    icon: Mail,
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-300",
  },
  ACTIVE: {
    label: "Active",
    icon: CheckCircle2,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-300",
  },
  LOCKED: {
    label: "Locked",
    icon: Lock,
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-300",
  },
  DISABLED: {
    label: "Disabled",
    icon: Slash,
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-300",
  },
  INVITATION_FAILED: {
    label: "Invitation failed",
    icon: AlertTriangle,
    color: "text-rose-800",
    bg: "bg-rose-100",
    border: "border-rose-400",
  },
  NO_LOGIN_NEEDS_WORK_EMAIL: {
    label: "Work email needed",
    icon: HelpCircle,
    color: "text-slate-700",
    bg: "bg-slate-50",
    border: "border-slate-300",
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
    <div className="space-y-4" data-testid="portal-access-sheet">
      {/* Status banner with icon and words */}
      <div
        className={`flex items-center justify-between p-3.5 rounded-xl border ${meta.bg} ${meta.border}`}
      >
        <div className="flex items-center gap-2.5">
          <StatusIcon className={`size-5 ${meta.color} shrink-0`} />
          <div>
            <span className="text-2xs uppercase tracking-wider font-bold text-slate-500 block">
              Account Status
            </span>
            <span
              data-testid="portal-access-status"
              className={`text-sm font-bold ${meta.color}`}
            >
              {meta.label}
            </span>
          </div>
        </div>
        <span
          className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${meta.border} ${meta.color} bg-white/70`}
        >
          {state?.status}
        </span>
      </div>

      {/* Account Info Details */}
      {state && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <span className="text-slate-500 font-medium block">Sign-in name</span>
            <span
              data-testid="portal-access-username"
              className="font-mono text-slate-900 font-semibold"
            >
              {state.username || state.workEmail || "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Work email</span>
            <span
              data-testid="portal-access-work-email"
              className="font-mono text-slate-900 font-semibold"
            >
              {state.workEmail || "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Last sign-in</span>
            <span
              data-testid="portal-access-last-signin"
              className="text-slate-800 font-medium"
            >
              {formatDate(state.lastSignInAt)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Invitation expiry</span>
            <span
              data-testid="portal-access-invitation-expiry"
              className={`font-medium ${state.invitationExpired ? "text-rose-700 font-bold" : "text-slate-800"
                }`}
            >
              {state.invitationExpiresAt
                ? `${formatDate(state.invitationExpiresAt)}${state.invitationExpired ? " (Expired)" : ""
                }`
                : "None"}
            </span>
          </div>
        </div>
      )}

      {/* Disabled reason */}
      {state?.disabledReason && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
          <span className="font-semibold block">Disabled Reason:</span>
          {state.disabledReason}
        </div>
      )}

      {/* Messages */}
      {error && (
        <div role="alert" className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs text-rose-800">
          {error}
        </div>
      )}
      {successMsg && (
        <div role="status" className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs text-emerald-800">
          {successMsg}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
        {/* Send / Resend Invitation */}
        {can("USER.INVITE") && state?.hasLogin &&
          ["NOT_ACTIVATED", "INVITED", "INVITATION_FAILED"].includes(state.status) && (
            <Button
              variant="default"
              size="sm"
              disabled={busy || state.deliveryPending}
              onClick={handleSendInvite}
              data-testid="portal-action-send-invite"
            >
              <Mail className="size-3.5 mr-1" />
              {busy
                ? "Sending…"
                : state.status === "INVITATION_FAILED"
                  ? "Retry invitation"
                  : state.status === "INVITED"
                    ? "Resend invitation"
                    : "Send invitation"}
            </Button>
          )}

        {/* Disable with reason */}
        {can("USER.DEACTIVATE") && state?.hasLogin &&
          state.status !== "DISABLED" &&
          state.status !== "NO_LOGIN_NEEDS_WORK_EMAIL" && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setDisableOpen(true)}
              data-testid="portal-action-disable"
              className="text-rose-700 border-rose-300 hover:bg-rose-50"
            >
              <UserX className="size-3.5 mr-1" />
              Disable login
            </Button>
          )}

        {/* Enable login */}
        {can("USER.REACTIVATE") && state?.hasLogin && state.status === "DISABLED" && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={handleEnableSubmit}
            data-testid="portal-action-enable"
            className="text-emerald-700 border-emerald-300 hover:bg-emerald-50"
          >
            <UserCheck className="size-3.5 mr-1" />
            Enable login
          </Button>
        )}

        {/* Change work email and sign-in name */}
        {can("EMPLOYEE_UPDATE") && state?.hasLogin && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => {
              setNewEmail(state.workEmail || "");
              setChangeEmailOpen(true);
            }}
            data-testid="portal-action-change-email"
          >
            <Edit className="size-3.5 mr-1" />
            Change work email
          </Button>
        )}

        {/* Code correction (System Admin Only) */}
        {isAdmin && state?.hasLogin && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => {
              setNewCode(state.employeeCode || "");
              setCorrectCodeOpen(true);
            }}
            data-testid="portal-action-correct-code"
            className="text-indigo-700 border-indigo-300 hover:bg-indigo-50"
          >
            <Shield className="size-3.5 mr-1" />
            Correct employee code
          </Button>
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
              <label htmlFor="disable-reason-input" className="text-xs font-semibold text-slate-700">
                Reason for disabling <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="disable-reason-input"
                data-testid="disable-reason-input"
                required
                value={disableReason}
                onChange={(e) => setDisableReason(e.target.value)}
                placeholder="e.g. Leave of absence, contract suspension, or security concern"
                rows={3}
                className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-rose-500 outline-none"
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
              <label htmlFor="new-work-email-input" className="text-xs font-semibold text-slate-700">
                New work email <span className="text-rose-600">*</span>
              </label>
              <input
                id="new-work-email-input"
                data-testid="new-work-email-input"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new.name@diez.ae"
                className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="change-email-reason-input" className="text-xs font-semibold text-slate-700">
                Reason for change <span className="text-rose-600">*</span>
              </label>
              <input
                id="change-email-reason-input"
                data-testid="change-email-reason-input"
                type="text"
                required
                value={changeEmailReason}
                onChange={(e) => setChangeEmailReason(e.target.value)}
                placeholder="e.g. Legal name update or email re-assignment"
                className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-blue-500 outline-none"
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
              <label htmlFor="correct-code-input" className="text-xs font-semibold text-slate-700">
                Corrected employee code <span className="text-rose-600">*</span>
              </label>
              <input
                id="correct-code-input"
                data-testid="correct-code-input"
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g. EMP-0042"
                className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-indigo-500 outline-none uppercase"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="correct-code-reason-input" className="text-xs font-semibold text-slate-700">
                Correction reason <span className="text-rose-600">*</span>
              </label>
              <input
                id="correct-code-reason-input"
                data-testid="correct-code-reason-input"
                type="text"
                required
                value={correctCodeReason}
                onChange={(e) => setCorrectCodeReason(e.target.value)}
                placeholder="e.g. Data entry error correction"
                className="w-full text-xs rounded-md border border-slate-300 p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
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
                className="bg-indigo-600 hover:bg-indigo-700"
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
      className="rounded-xl border border-border bg-card px-4 py-3"
      aria-label="Portal access panel"
      data-testid="portal-access-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Portal access</h3>
          {compact && state && (
            <span className="text-xs text-muted-foreground">
              {statusMeta[state.status]?.label || state.status}
            </span>
          )}
        </div>
        {compact && <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              data-testid="open-portal-access-sheet-btn"
              className="text-xs"
            >
              Manage access
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:max-w-md p-5 overflow-y-auto">
            <SheetHeader className="mb-4">
              <SheetTitle>Portal Access & Sign-in</SheetTitle>
              <SheetDescription>
                Manage login credentials, invitations, and identity state for this employee.
              </SheetDescription>
            </SheetHeader>
            {content}
          </SheetContent>
        </Sheet>}
      </div>

      {!compact && content}
    </section>
  );
}
