"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  createVendorUser,
  getVendorUsers,
  updateVendorUser,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorUserItem, VendorUsersResponse } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

function extractApiError(err: unknown, fallback: string): string {
  const e = err as {
    response?: {
      data?: {
        message?: string;
        details?: { errors?: Array<{ message?: string }> };
        error?: {
          message?: string;
          details?: { errors?: Array<{ message?: string }> };
        };
      };
    };
    message?: string;
  };
  const body = e?.response?.data?.error ?? e?.response?.data;
  const firstField = body?.details?.errors?.[0]?.message;
  return firstField ?? body?.message ?? e?.message ?? fallback;
}

export default function VendorUsersPage() {
  const { lang, t } = useVendorPortal();
  const [data, setData] = React.useState<VendorUsersResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);
  const [actionErr, setActionErr] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = React.useState<string | null>(null);

  // Add user sheet
  const [addOpen, setAddOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newEmail, setNewEmail] = React.useState("");
  const [newAdmin, setNewAdmin] = React.useState(false);
  const [addErr, setAddErr] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);

  const load = React.useCallback(
    async (fromEffect = false) => {
      if (!fromEffect) {
        setLoading(true);
        setError(false);
      }
      try {
        const res = await getVendorUsers(lang);
        setData(res);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [lang],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  const replaceUserRow = (updated: VendorUserItem) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((u) => (u.userId === updated.userId ? updated : u)),
          }
        : prev,
    );
  };

  const handleToggleAdmin = async (user: VendorUserItem) => {
    setBusyId(user.userId);
    setActionErr(null);
    try {
      const updated = await updateVendorUser(
        user.userId,
        { isVendorAdmin: !user.isVendorAdmin },
        lang,
      );
      replaceUserRow(updated);
    } catch (err) {
      setActionErr(extractApiError(err, "Could not update user role."));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (user: VendorUserItem, nextActive: boolean) => {
    setBusyId(user.userId);
    setActionErr(null);
    try {
      const updated = await updateVendorUser(user.userId, { isActive: nextActive }, lang);
      replaceUserRow(updated);
      setConfirmDeactivateId(null);
    } catch (err) {
      setActionErr(extractApiError(err, "Could not update user status."));
    } finally {
      setBusyId(null);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      setAddErr("Name and email are required.");
      return;
    }
    setAdding(true);
    setAddErr(null);
    try {
      const created = await createVendorUser(
        {
          displayName: newName.trim(),
          email: newEmail.trim(),
          isVendorAdmin: newAdmin,
        },
        lang,
      );
      setData((prev) =>
        prev ? { ...prev, items: [created, ...prev.items] } : prev,
      );
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewAdmin(false);
      toast.success(t("common.save"));
    } catch (err) {
      setAddErr(extractApiError(err, "Could not add user."));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            href="/vendor"
            aria-label={t("nav.home")}
            className="size-10 rounded-md flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
          >
            <ArrowLeft className="size-5 rtl:rotate-180" />
          </Link>
          <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
            {t("account.users")}
          </h1>
        </div>

        {data?.canManage && (
          <Button
            type="button"
            onClick={() => {
              setAddErr(null);
              setAddOpen(true);
            }}
            className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold gap-1.5"
          >
            <Plus className="size-4" />
            <span>{t("users.add")}</span>
          </Button>
        )}
      </div>
      <p className="max-w-prose text-sm text-muted-foreground">{t("users.context")}</p>

      {actionErr && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#8A2A22] bg-[#F3D9D4] text-[#8A2A22] p-3 text-sm font-medium"
        >
          {actionErr}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-[12px]" />
          <Skeleton className="h-24 w-full rounded-[12px]" />
        </div>
      ) : error || !data ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load users. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load()}
            className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))] lg:items-start lg:gap-3 lg:space-y-0">
          {data.items.map((u) => {
            const isActive = u.status !== "INACTIVE";
            const isBusy = busyId === u.userId;
            return (
              <article
                key={u.userId}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-base font-semibold text-[var(--text-primary)]">
                        <bdi>{u.displayName}</bdi>
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {u.isVendorAdmin ? t("users.admin") : t("users.member")}
                      </span>
                    </div>
                    {u.lastSignInText && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {u.lastSignInText}
                      </p>
                    )}
                  </div>

                  <span
                    className={cn(
                      "text-xs font-medium",
                      u.status === "ACTIVE"
                        ? "text-emerald-800 dark:text-emerald-300"
                        : u.status === "INVITED"
                          ? "text-sky-800 dark:text-sky-300"
                          : "text-muted-foreground",
                    )}
                  >
                    {u.statusText}
                  </span>
                </div>

                {data.canManage && (
                  <div className="pt-2 border-t border-[var(--border)] flex items-center gap-2 flex-wrap">
                    {confirmDeactivateId === u.userId ? (
                      <div className="flex items-center gap-2 w-full flex-wrap">
                        <span className="text-xs text-[var(--text-secondary)] me-auto">
                          {t("users.deactivate")}?
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => setConfirmDeactivateId(null)}
                          className="min-h-[44px] border-[var(--field-border)]"
                        >
                          {t("common.cancel")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(u, false)}
                          className="min-h-[44px] bg-[#8A2A22] text-white hover:bg-[#70221B]"
                        >
                          {t("common.confirm")}
                        </Button>
                      </div>
                    ) : (
                      <>
                        {isActive && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleToggleAdmin(u)}
                            className="min-h-[44px] border-[var(--field-border)] text-[var(--secondary)] font-medium"
                          >
                            {u.isVendorAdmin
                              ? t("users.removeAdmin")
                              : t("users.makeAdmin")}
                          </Button>
                        )}
                        {isActive ? (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => setConfirmDeactivateId(u.userId)}
                            className="min-h-[44px] border-[var(--field-border)] text-[var(--text-primary)]"
                          >
                            {t("users.deactivate")}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleToggleActive(u, true)}
                            className="min-h-9 border-[var(--field-border)] text-[var(--secondary)] font-semibold"
                          >
                            {t("users.reactivate")}
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add User Sheet */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent side="bottom" className="max-w-[720px] mx-auto rounded-t-[16px]">
          <SheetHeader>
            <SheetTitle>{t("users.add")}</SheetTitle>
          </SheetHeader>
          <form onSubmit={(e) => void handleAddUser(e)} className="space-y-4 py-4">
            {addErr && (
              <p role="alert" className="text-sm text-[#8A2A22] font-medium">
                {addErr}
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="add-user-name">Name</Label>
              <Input
                id="add-user-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-[44px] border-[var(--field-border)]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-user-email">Email</Label>
              <Input
                id="add-user-email"
                type="email"
                dir="ltr"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="min-h-[44px] border-[var(--field-border)]"
              />
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <Label htmlFor="add-user-admin" className="cursor-pointer">
                {t("users.admin")}
              </Label>
              <Switch
                id="add-user-admin"
                checked={newAdmin}
                onCheckedChange={setNewAdmin}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={adding}
                onClick={() => setAddOpen(false)}
                className="min-h-[44px] flex-1 border-[var(--field-border)]"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={adding}
                className="min-h-[44px] flex-1 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold"
              >
                {t("common.save")}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
