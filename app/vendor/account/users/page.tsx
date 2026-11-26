"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AccountErrorSummary, AccountHeading, AccountLoadError, AccountLoading,
  accountAction, accountCard, accountField, accountPrimary, focusAccountErrors, type AccountFormError,
} from "@/components/vendor-portal/AccountUi";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { vendorAccountApi, vendorAccountError } from "@/lib/vendor-portal/account-api";
import { TONE_CHIP_CLASSES } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorAccountUser, VendorAccountUsersResponse, VendorUserCreate, VendorUserUpdate } from "@/lib/vendor-portal/types";

const usersForm = "company-user";
const defaultFields: VendorUserCreate = { displayName: "", email: "", isVendorAdmin: false };
const statusTones = { ACTIVE: "success", INVITED: "info", INACTIVE: "neutral" } as const;

export default function VendorUsersPage() {
  const { me, loading, lang, t } = useVendorPortal();
  const queryClient = useQueryClient();
  const queryKey = ["vendor-account", me?.vendor.vendorId, lang, "users", me?.user.userId] as const;
  const users = useQuery({
    queryKey, queryFn: () => vendorAccountApi.users(lang),
    enabled: !loading && Boolean(me), staleTime: 60_000, retry: false,
  });

  const [open, setOpen] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [fields, setFields] = useState(defaultFields);
  const [formErrors, setFormErrors] = useState<AccountFormError[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<VendorAccountUser | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const statusTrigger = useRef<HTMLButtonElement>(null);
  const cancelTrigger = useRef<HTMLButtonElement>(null);
  const dirty = Boolean(fields.displayName || fields.email || fields.isVendorAdmin);

  function recordUser(user: VendorAccountUser) {
    queryClient.setQueryData<VendorAccountUsersResponse>(queryKey, (current) => {
      if (!current) return current;
      const existing = current.items.some(({ userId }) => userId === user.userId);
      const items = existing ? current.items.map((item) => item.userId === user.userId ? user : item) : [user, ...current.items];
      return { ...current, items };
    });
    void queryClient.invalidateQueries({
      queryKey: ["vendor-account", queryKey[1]],
      predicate: ({ queryKey: key }) => key[3] === "users" && (key[2] !== lang || key[4] !== queryKey[4]),
      refetchType: "none",
    });
  }

  function closeSheet() {
    setFields(defaultFields);
    setFormErrors([]);
    setDiscard(false);
    setOpen(false);
  }

  function changeSheet(next: boolean) {
    if (pending.current) return;
    if (next) setOpen(true);
    else if (dirty) setDiscard(true);
    else closeSheet();
  }

  async function addUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFormErrors([]);
    try {
      recordUser(await vendorAccountApi.addUser({
        ...fields, displayName: fields.displayName.trim(), email: fields.email.trim(),
      }, lang));
      closeSheet();
    } catch (error) {
      const response = vendorAccountError(error);
      setFormErrors(response?.details?.errors?.length
        ? response.details.errors.map(({ field, message }) => ({ field: ["displayName", "email"].includes(field) ? field : undefined, message }))
        : [{ message: response?.message || t("common.requestFailed") }]);
      focusAccountErrors(usersForm);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function updateUser(user: VendorAccountUser, change: VendorUserUpdate, confirmed: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setActionError(null);
    setStatusError(null);
    try {
      recordUser(await vendorAccountApi.updateUser(user.userId, change, lang));
      if (confirmed) setConfirmUser(null);
    } catch (error) {
      const message = vendorAccountError(error)?.message || t("common.requestFailed");
      if (confirmed) setStatusError(message);
      else setActionError(message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AccountHeading>{t("account.users")}</AccountHeading>
        {users.data?.canManage && (
          <Sheet open={open} onOpenChange={changeSheet}>
            <SheetTrigger asChild><Button className={accountPrimary}>{t("users.add")}</Button></SheetTrigger>
            <SheetContent side="bottom" aria-describedby={undefined}
              className="mx-auto max-h-[90dvh] max-w-2xl overflow-y-auto rounded-t-xl border-border bg-[var(--surface)] p-4 motion-reduce:animate-none [&>button:last-child]:hidden sm:p-6">
              <SheetTitle className="text-lg">{t("users.add")}</SheetTitle>
              <form onSubmit={addUser} noValidate className="space-y-4" aria-busy={open && busy}>
                <AccountErrorSummary idPrefix={usersForm} errors={formErrors} />
                {(["displayName", "email"] as const).map((field) => {
                  const message = formErrors.find((error) => error.field === field)?.message;
                  const id = `${usersForm}-${field}`;
                  return (
                    <div key={field} className="space-y-2">
                      <Label htmlFor={id}>{t(field === "displayName" ? "account.name" : "account.email")}</Label>
                      <Input id={id} className={accountField} value={fields[field]} required disabled={busy}
                        type={field === "email" ? "email" : "text"} dir={field === "email" ? "ltr" : "auto"}
                        autoComplete={field === "email" ? "email" : "name"} aria-invalid={Boolean(message)}
                        aria-describedby={message ? `${id}-error` : undefined}
                        onChange={(event) => {
                          setFields({ ...fields, [field]: event.currentTarget.value });
                          setFormErrors((errors) => errors.filter((error) => error.field !== field));
                        }} />
                      {message && <p id={`${id}-error`} className="text-sm">{message}</p>}
                    </div>
                  );
                })}
                <div className="flex w-fit items-center">
                  <Checkbox id="company-user-admin" checked={fields.isVendorAdmin} disabled={busy}
                    className="size-11 border-[var(--field-border)] text-secondary hover:border-[var(--field-border)] focus-visible:ring-secondary motion-reduce:transition-none motion-reduce:[&>span]:animate-none"
                    onCheckedChange={(checked) => setFields({ ...fields, isVendorAdmin: checked === true })} />
                  <Label htmlFor="company-user-admin" className="flex min-h-11 cursor-pointer items-center px-2">{t("users.admin")}</Label>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button ref={cancelTrigger} type="button" variant="outline" className={accountAction} onClick={() => changeSheet(false)} disabled={busy}>{t("common.cancel")}</Button>
                  <Button type="submit" className={accountPrimary} disabled={busy}>{t("common.save")}</Button>
                </div>
              </form>
            </SheetContent>
          </Sheet>
        )}
      </div>

      {loading || (Boolean(me) && users.isPending) ? <AccountLoading /> : users.isError && !users.data ? (
        <AccountLoadError error={vendorAccountError(users.error)} retry={() => void users.refetch()} />
      ) : users.data && (
        <>
          {actionError && <p role="alert" className={accountCard}>{actionError}</p>}
          <ul className="space-y-3">
            {users.data.items.map((user) => (
              <li key={user.userId} className={`${accountCard} flex flex-wrap justify-between gap-3`}>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 wrap-anywhere font-semibold"><bdi>{user.displayName}</bdi></h2>
                    <Badge variant="outline" className={TONE_CHIP_CLASSES[statusTones[user.status]]}>{user.statusText}</Badge>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{t(user.isVendorAdmin ? "users.admin" : "users.member")}</p>
                  {user.lastSignInText && <p className="text-sm text-[var(--text-secondary)]">{t("users.lastSignIn")} <bdi>{user.lastSignInText}</bdi></p>}
                </div>
                {users.data.canManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" className={accountAction} disabled={busy} onClick={() => void updateUser(user, { isVendorAdmin: !user.isVendorAdmin }, false)}>
                      {t(user.isVendorAdmin ? "users.removeAdmin" : "users.makeAdmin")}
                    </Button>
                    <Button variant="outline" className={accountAction} disabled={busy} onClick={(event) => {
                      statusTrigger.current = event.currentTarget;
                      setStatusError(null);
                      setConfirmUser(user);
                    }}>{t(user.status === "INACTIVE" ? "users.reactivate" : "users.deactivate")}</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <AlertDialog open={discard} onOpenChange={setDiscard}>
        <AlertDialogContent aria-describedby={undefined} className="motion-reduce:animate-none" onCloseAutoFocus={(event) => {
          event.preventDefault();
          cancelTrigger.current?.focus();
        }}>
          <AlertDialogTitle>{t("common.discard")}</AlertDialogTitle>
          <AlertDialogFooter>
            <AlertDialogCancel className={accountAction}>{t("common.cancel")}</AlertDialogCancel>
            <Button className={accountPrimary} onClick={closeSheet}>{t("common.confirm")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(confirmUser)} onOpenChange={(next) => {
        if (!next && !pending.current) setConfirmUser(null);
      }}>
        <AlertDialogContent aria-describedby={undefined} className="motion-reduce:animate-none" onCloseAutoFocus={(event) => {
          event.preventDefault();
          statusTrigger.current?.focus();
        }}>
          {confirmUser && (
            <>
              <AlertDialogTitle>{t(confirmUser.status === "INACTIVE" ? "users.reactivate" : "users.deactivate")}</AlertDialogTitle>
              <p className="wrap-anywhere"><bdi>{confirmUser.displayName}</bdi></p>
              {statusError && <p role="alert">{statusError}</p>}
              <AlertDialogFooter>
                <AlertDialogCancel className={accountAction} disabled={busy}>{t("common.cancel")}</AlertDialogCancel>
                <Button className={accountPrimary} disabled={busy}
                  onClick={() => void updateUser(confirmUser, { isActive: confirmUser.status === "INACTIVE" }, true)}>{t("common.confirm")}</Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
