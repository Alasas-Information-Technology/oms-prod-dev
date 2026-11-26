"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AccountErrorSummary, AccountHeading, AccountLoadError, AccountLoading,
  accountAction, accountCard, accountField, accountPrimary, focusAccountErrors, type AccountFormError,
} from "@/components/vendor-portal/AccountUi";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { vendorAccountApi, vendorAccountError } from "@/lib/vendor-portal/account-api";
import { useVendorPortal, type VendorMessageKey } from "@/lib/vendor-portal/i18n";
import type { VendorCompanyDocument, VendorCompanyDocumentsResponse, VendorDocumentFileType, VendorDocumentUpload } from "@/lib/vendor-portal/types";
import { useAccountDocuments } from "@/lib/vendor-portal/use-account-documents";

const listPath = "/vendor/account/documents";
const formId = "company-document";
const mimes: Record<VendorDocumentFileType, string> = { PDF: "application/pdf", JPEG: "image/jpeg", PNG: "image/png" };
const extensions: Record<VendorDocumentFileType, string[]> = { PDF: ["pdf"], JPEG: ["jpeg", "jpg"], PNG: ["png"] };

export default function UploadDocumentPage() {
  const { requirementId } = useParams<{ requirementId: string }>();
  const { t } = useVendorPortal();
  const { query, queryKey, loading } = useAccountDocuments();
  const item = query.data?.items.find((document) => document.requirementId === requirementId);

  if (loading) return <AccountLoading />;
  if (query.isError && !query.data) return <AccountLoadError error={vendorAccountError(query.error)} retry={() => void query.refetch()} />;
  if (!item?.canUpload) return <AccountHeading back={{ href: listPath, label: t("account.documents") }}>{t("account.documents")}</AccountHeading>;
  return <UploadForm key={requirementId} item={item} queryKey={queryKey} />;
}

function UploadForm({ item, queryKey }: { item: VendorCompanyDocument; queryKey: ReturnType<typeof useAccountDocuments>["queryKey"] }) {
  const { lang, t } = useVendorPortal();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<VendorDocumentUpload>({});
  const [errors, setErrors] = useState<AccountFormError[]>([]);
  const [saving, setSaving] = useState(false);
  const [discard, setDiscard] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const dirty = Boolean(file || Object.values(fields).some(Boolean));
  const { rules } = item;
  const action = t(item.latest ? "docs.uploadNew" : "docs.upload");
  const fieldError = (field: string) => errors.find((error) => error.field === field)?.message;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const inputs: { field: keyof VendorDocumentUpload; label: VendorMessageKey; type: "text" | "date"; required?: boolean }[] = [];
  if (rules.documentNumber === "OPTIONAL") inputs.push({ field: "documentNumber", label: "docs.documentNumber", type: "text" });
  if (rules.issueDate === "OPTIONAL") inputs.push({ field: "issueDate", label: "docs.issueDate", type: "date" });
  if (rules.expiryRule !== "NONE") inputs.push({ field: "expiryDate", label: "docs.expiryDate", type: "date", required: rules.expiryRule === "REQUIRED" });

  function showErrors(next: AccountFormError[]) {
    setErrors(next);
    focusAccountErrors(formId);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const next: AccountFormError[] = [];
    const extension = file?.name.split(".").pop()?.toLowerCase() ?? "";
    if (!file || file.size === 0) next.push({ field: "file", message: t("docs.fileRequired") });
    else if (!rules.fileTypes.some((type) => extensions[type].includes(extension) && (!file.type || file.type === mimes[type]))) {
      next.push({ field: "file", message: t("docs.fileType") });
    } else if (file.size > rules.maxSizeMb * 1024 * 1024) {
      next.push({ field: "file", message: t("docs.fileSize", { max: rules.maxSizeMb }) });
    }
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const body = Object.fromEntries(inputs.flatMap(({ field }) => fields[field]?.trim() ? [[field, fields[field].trim()]] : [])) as VendorDocumentUpload;
    if (rules.expiryRule === "REQUIRED" && (!body.expiryDate || body.expiryDate <= today)) next.push({ field: "expiryDate", message: t("docs.expiryFuture") });
    if (body.issueDate && body.issueDate > today) next.push({ field: "issueDate", message: t("docs.issuePast") });
    else if (body.issueDate && body.expiryDate && body.issueDate >= body.expiryDate) next.push({ field: "issueDate", message: t("docs.issueBeforeExpiry") });
    if (next.length || !file) return showErrors(next);

    pending.current = true;
    setSaving(true);
    setErrors([]);
    try {
      const updated = await vendorAccountApi.upload(item.requirementId, file, body, lang);
      // Only the list endpoint can provide the updated summary sentence.
      queryClient.setQueryData<VendorCompanyDocumentsResponse>(queryKey, (current) => current && ({
        ...current, items: current.items.map((row) => row.requirementId === updated.requirementId ? updated : row),
      }));
      void queryClient.invalidateQueries({ queryKey: ["vendor-account", queryKey[1]], predicate: ({ queryKey: key }) => key[3] === "documents", refetchType: "none" });
      toast.success(updated.stateText);
      router.replace(listPath);
    } catch (error) {
      const response = vendorAccountError(error);
      const allowed = new Set<string>(["file", ...inputs.map(({ field }) => field)]);
      showErrors(response?.details?.errors?.length
        ? response.details.errors.map(({ field, message }) => ({ field: allowed.has(field) ? field : undefined, message }))
        : [{ field: response?.code === "FILE_REJECTED" ? "file" : undefined, message: response?.message || t("common.requestFailed") }]);
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <AccountHeading><bdi>{item.name}</bdi></AccountHeading>
      {item.description && <p className="wrap-anywhere text-[var(--text-secondary)]">{item.description}</p>}
      <form noValidate onSubmit={submit} className="space-y-4" aria-busy={saving}>
        <AccountErrorSummary idPrefix={formId} errors={errors} />
        <div className={`${accountCard} space-y-4`}>
          <div className="space-y-2">
            <Label htmlFor={`${formId}-file`}>{t("docs.file")}</Label>
            <Input id={`${formId}-file`} type="file" dir="ltr" className={accountField} required disabled={saving}
              accept={rules.fileTypes.map((type) => mimes[type]).join(",")}
              aria-invalid={Boolean(fieldError("file"))}
              aria-describedby={`${formId}-file-rules${fieldError("file") ? ` ${formId}-file-error` : ""}`}
              onChange={(event) => {
                setFile(event.currentTarget.files?.[0] ?? null);
                setErrors((current) => current.filter((error) => error.field !== "file"));
              }} />
            <p id={`${formId}-file-rules`} className="text-sm text-[var(--text-secondary)]"><bdi dir="ltr">{rules.fileTypes.join(", ")} · {rules.maxSizeMb} MB</bdi></p>
            {file && <p className="wrap-anywhere text-sm"><bdi>{file.name}</bdi></p>}
            {fieldError("file") && <p id={`${formId}-file-error`} className="text-sm">{fieldError("file")}</p>}
          </div>
          {inputs.map(({ field, label, type, required }) => (
            <div key={field} className="space-y-2">
              <Label htmlFor={`${formId}-${field}`}>{t(label)} ({t(required ? "docs.required" : "docs.optional")})</Label>
              <Input id={`${formId}-${field}`} type={type} dir="ltr" className={accountField} required={required} disabled={saving}
                value={fields[field] ?? ""} aria-invalid={Boolean(fieldError(field))} aria-describedby={fieldError(field) ? `${formId}-${field}-error` : undefined}
                onChange={(event) => {
                  setFields({ ...fields, [field]: event.currentTarget.value });
                  setErrors((current) => current.filter((error) => error.field !== field));
                }} />
              {fieldError(field) && <p id={`${formId}-${field}-error`} className="text-sm">{fieldError(field)}</p>}
            </div>
          ))}
        </div>
        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap justify-end gap-2 border-t border-border bg-[var(--surface)] py-3 lg:bottom-0">
          <Button ref={cancelRef} type="button" variant="outline" className={accountAction} disabled={saving}
            onClick={() => dirty ? setDiscard(true) : router.replace(listPath)}>{t("common.cancel")}</Button>
          <Button type="submit" className={accountPrimary} disabled={saving}>{action}</Button>
        </div>
      </form>
      <AlertDialog open={discard} onOpenChange={setDiscard}>
        <AlertDialogContent aria-describedby={undefined} onCloseAutoFocus={(event) => { event.preventDefault(); cancelRef.current?.focus(); }}>
          <AlertDialogTitle>{t("common.discard")}</AlertDialogTitle>
          <AlertDialogFooter>
            <AlertDialogCancel className={accountAction}>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction className={accountPrimary} onClick={() => router.replace(listPath)}>{t("common.confirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
