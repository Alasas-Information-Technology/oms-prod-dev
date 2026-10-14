"use client";

import * as React from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useForceChangePassword } from "@/hooks/useAuthorization";
import { UserDetailDto } from "@/lib/types/authorization.types";

interface ForceChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserDetailDto;
}

function PasswordRule({
  valid,
  children,
}: {
  valid: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-center gap-2 text-xs ${
        valid
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-muted-foreground"
      }`}
    >
      <span
        className={`size-1.5 shrink-0 rounded-full ${
          valid
            ? "bg-emerald-500"
            : "bg-muted-foreground/40"
        }`}
      />

      {children}
    </div>
  );
}

export function ForceChangePasswordDialog({
  open,
  onOpenChange,
  user,
}: ForceChangePasswordDialogProps) {
  const [newPassword, setNewPassword] =
    React.useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = React.useState("");

  const [
    showPassword,
    setShowPassword,
  ] = React.useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = React.useState(false);

  const [
    localError,
    setLocalError,
  ] = React.useState("");

  const forceChangePasswordMutation =
    useForceChangePassword({
      onSuccess: () => {
        toast.success(
          "Password updated successfully.",
        );

        onOpenChange(false);
      },

      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to update password",
        );
      },
    });

  React.useEffect(() => {
    if (!open) {
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setLocalError("");
    }
  }, [open]);

  const displayName =
    user.profile?.displayName ||
    `${user.profile?.firstName || ""} ${
      user.profile?.lastName || ""
    }`.trim() ||
    user.username;

  const hasMinimumLength =
    newPassword.length >= 8;

  const hasUppercase =
    /[A-Z]/.test(newPassword);

  const hasLowercase =
    /[a-z]/.test(newPassword);

  const hasNumber =
    /\d/.test(newPassword);

  const passwordsMatch =
    Boolean(newPassword) &&
    newPassword === confirmPassword;

  const passwordValid =
    hasMinimumLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    passwordsMatch;

  const handleSubmit = (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    setLocalError("");

    if (!hasMinimumLength) {
      setLocalError(
        "Password must be at least 8 characters long.",
      );

      return;
    }

    if (
      !hasUppercase ||
      !hasLowercase ||
      !hasNumber
    ) {
      setLocalError(
        "Password must contain uppercase, lowercase and numeric characters.",
      );

      return;
    }

    if (
      newPassword !==
      confirmPassword
    ) {
      setLocalError(
        "The passwords do not match.",
      );

      return;
    }

    forceChangePasswordMutation.mutate({
      id: user.userId,

      dto: {
        newPassword,
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[520px]">
        <div className="h-1 bg-rose-500" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                <KeyRound className="size-5" />
              </div>

              <div>
                <DialogTitle>
                  Force password change
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Set a new password for{" "}
                  <strong>
                    {displayName}
                  </strong>
                  . This is an administrator security action.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 px-6 pb-6 pt-5"
        >
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-rose-700 dark:text-rose-300" />

            <div>
              <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Administrative override
              </p>

              <p className="mt-1 text-xs leading-relaxed text-rose-800/80 dark:text-rose-300/80">
                Use this only when a normal password-reset workflow is not suitable.
              </p>
            </div>
          </div>

          {localError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />

              {localError}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="users2-new-password">
              New password *
            </Label>

            <div className="relative">
              <Input
                id="users2-new-password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(
                    event.target.value,
                  );

                  setLocalError("");
                }}
                placeholder="Enter secure password"
                autoComplete="new-password"
                className="pr-10"
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (current) =>
                      !current,
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="users2-confirm-password">
              Confirm password *
            </Label>

            <div className="relative">
              <Input
                id="users2-confirm-password"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(
                    event.target.value,
                  );

                  setLocalError("");
                }}
                placeholder="Re-enter password"
                autoComplete="new-password"
                className="pr-10"
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (current) =>
                      !current,
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={
                  showConfirmPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border/70 bg-muted/20 p-4">
            <p className="text-xs font-semibold text-foreground">
              Password requirements
            </p>

            <PasswordRule
              valid={
                hasMinimumLength
              }
            >
              At least 8 characters
            </PasswordRule>

            <PasswordRule
              valid={
                hasUppercase
              }
            >
              Contains an uppercase letter
            </PasswordRule>

            <PasswordRule
              valid={
                hasLowercase
              }
            >
              Contains a lowercase letter
            </PasswordRule>

            <PasswordRule
              valid={
                hasNumber
              }
            >
              Contains a number
            </PasswordRule>

            <PasswordRule
              valid={
                passwordsMatch
              }
            >
              Both passwords match
            </PasswordRule>
          </div>

          {passwordValid && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300">
              <ShieldCheck className="size-4 shrink-0" />

              Password meets the required rules.
            </div>
          )}

          <DialogFooter className="border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenChange(false)
              }
              disabled={
                forceChangePasswordMutation.isPending
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                forceChangePasswordMutation.isPending ||
                !passwordValid
              }
            >
              {forceChangePasswordMutation.isPending
                ? "Updating..."
                : "Change password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}