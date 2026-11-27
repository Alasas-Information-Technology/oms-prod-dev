"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVendorCompanyDocuments,
  uploadVendorCompanyDocument,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorCompanyDocumentItem } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

type FieldKey = "file" | "documentNumber" | "issueDate" | "expiryDate";

interface ErrorEntry {
  id: string;
  field: FieldKey | "form";
  message: string;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function VendorDocumentUploadPage() {
  const params = useParams<{ requirementId: string }>();
  const router = useRouter();
  const requirementId = params.requirementId;
  const { lang, t } = useVendorPortal();

  const [item, setItem] = React.useState<VendorCompanyDocumentItem | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  const [file, setFile] = React.useState<File | null>(null);
  const [documentNumber, setDocumentNumber] = React.useState("");
  const [issueDate, setIssueDate] = React.useState("");
  const [expiryDate, setExpiryDate] = React.useState("");
  const [errors, setErrors] = React.useState<ErrorEntry[]>([]);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const errorSummaryRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getVendorCompanyDocuments(lang);
        if (cancelled) return;
        const found = res.items.find((i) => i.requirementId === requirementId) ?? null;
        setItem(found);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requirementId, lang]);

  const fieldError = (key: FieldKey) =>
    errors.find((e) => e.field === key)?.message;

  const focusSummary = () => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
      errorSummaryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const handleChooseFile = (next: File | null) => {
    setFile(next);
    if (!next || !item) return;
    const allowed = item.rules.fileTypes.map((ft) => ft.toLowerCase());
    const ext = next.name.split(".").pop()?.toLowerCase() ?? "";
    const maxBytes = item.rules.maxSizeMb * 1024 * 1024;
    const nextErrors = errors.filter((e) => e.field !== "file");
    if (allowed.length > 0 && !allowed.includes(ext)) {
      nextErrors.unshift({
        id: "doc-file-btn",
        field: "file",
        message: `Allowed file types: ${item.rules.fileTypes.join(", ")}.`,
      });
    } else if (next.size > maxBytes) {
      nextErrors.unshift({
        id: "doc-file-btn",
        field: "file",
        message: `File must be ${item.rules.maxSizeMb} MB or smaller.`,
      });
    }
    setErrors(nextErrors);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;

    const nextErrors: ErrorEntry[] = [];
    if (!file) {
      nextErrors.push({ id: "doc-file-btn", field: "file", message: "Please choose a file." });
    } else {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = item.rules.fileTypes.map((ft) => ft.toLowerCase());
      if (allowed.length > 0 && !allowed.includes(ext)) {
        nextErrors.push({
          id: "doc-file-btn",
          field: "file",
          message: `Allowed file types: ${item.rules.fileTypes.join(", ")}.`,
        });
      } else if (file.size > item.rules.maxSizeMb * 1024 * 1024) {
        nextErrors.push({
          id: "doc-file-btn",
          field: "file",
          message: `File must be ${item.rules.maxSizeMb} MB or smaller.`,
        });
      }
    }

    if (item.rules.expiryRule === "REQUIRED" && !expiryDate) {
      nextErrors.push({
        id: "doc-expiryDate",
        field: "expiryDate",
        message: "Expiry date is required.",
      });
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      focusSummary();
      return;
    }

    setSubmitting(true);
    setErrors([]);
    try {
      const formData = new FormData();
      formData.append("file", file!);
      const payload: Record<string, string> = {};
      if (item.rules.documentNumber !== "NONE" && documentNumber.trim()) {
        payload.documentNumber = documentNumber.trim();
      }
      if (item.rules.issueDate !== "NONE" && issueDate) {
        payload.issueDate = issueDate;
      }
      if (item.rules.expiryRule !== "NONE" && expiryDate) {
        payload.expiryDate = expiryDate;
      }
      formData.append("data", JSON.stringify(payload));

      await uploadVendorCompanyDocument(requirementId, formData, lang);
      router.push(`/vendor/account/documents?uploaded=${encodeURIComponent(requirementId)}`);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: {
          data?: {
            code?: string;
            message?: string;
            details?: { errors?: Array<{ field?: string; message?: string }> };
            error?: {
              code?: string;
              message?: string;
              details?: { errors?: Array<{ field?: string; message?: string }> };
            };
          };
        };
        message?: string;
      };
      const body = apiErr?.response?.data?.error ?? apiErr?.response?.data;
      const fieldList = body?.details?.errors;
      if (Array.isArray(fieldList) && fieldList.length > 0) {
        setErrors(
          fieldList.map((fe) => {
            const f = (fe.field as FieldKey) || "form";
            const id =
              f === "file"
                ? "doc-file-btn"
                : f === "documentNumber" || f === "issueDate" || f === "expiryDate"
                  ? `doc-${f}`
                  : "doc-file-btn";
            return {
              id,
              field: f,
              message: fe.message || body?.message || "Invalid value.",
            };
          }),
        );
      } else {
        const msg = body?.message || apiErr?.message || "Could not upload document.";
        const code = body?.code;
        setErrors([
          {
            id: "doc-file-btn",
            field: "form",
            message: code ? `${code}: ${msg}` : msg,
          },
        ]);
      }
      focusSummary();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full rounded-[12px]" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <p className="text-base text-[var(--text-primary)]">Document requirement not found.</p>
        <Button asChild variant="outline" className="min-h-[44px] border-[var(--field-border)]">
          <Link href="/vendor/account/documents">{t("account.documents")}</Link>
        </Button>
      </div>
    );
  }

  const hasExtraFields =
    item.rules.documentNumber !== "NONE" ||
    item.rules.issueDate !== "NONE" ||
    item.rules.expiryRule !== "NONE";

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5 pb-24 lg:max-w-5xl">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor/account/documents"
          aria-label={t("account.documents")}
          className="size-10 rounded-md flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
          <bdi>{item.name}</bdi>
        </h1>
      </div>

      {errors.length > 0 && (
        <div
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
          className="rounded-[12px] border border-[#8A2A22] bg-[#F3D9D4] text-[#8A2A22] p-4 space-y-2 focus:outline-2 focus:outline-[#8A2A22]"
        >
          <p className="text-sm font-semibold">{t("cv.errorsTitle")}</p>
          <ul className="list-disc ps-5 space-y-1 text-sm">
            {errors.map((errItem, idx) => (
              <li key={`${errItem.id}-${idx}`}>
                <a
                  href={`#${errItem.id}`}
                  onClick={(ev) => {
                    ev.preventDefault();
                    document.getElementById(errItem.id)?.focus();
                  }}
                  className="underline underline-offset-2 font-medium"
                >
                  {errItem.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* File chooser */}
      <div className="space-y-2">
        <input
          ref={fileInputRef}
          id="doc-file"
          type="file"
          className="sr-only"
          accept={item.rules.fileTypes.map((ft) => `.${ft.toLowerCase()}`).join(",")}
          onChange={(e) => handleChooseFile(e.target.files?.[0] ?? null)}
        />

        {file ? (
          <div
            className={cn(
              "rounded-[12px] border bg-[var(--surface)] p-4 flex items-center justify-between gap-3",
              fieldError("file") ? "border-[#8A2A22]" : "border-[var(--border)]",
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="size-5 text-[var(--secondary)] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {file.name}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
            <Button
              id="doc-file-btn"
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] shrink-0 border-[var(--field-border)] text-[var(--secondary)] font-semibold"
            >
              {t("cv.changeFile")}
            </Button>
          </div>
        ) : (
          <button
            id="doc-file-btn"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleChooseFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={cn(
              "w-full min-h-[112px] rounded-[12px] border border-dashed bg-[var(--surface)] p-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer hover:bg-[var(--surface-2)] transition-colors",
              fieldError("file") ? "border-[#8A2A22]" : "border-[var(--field-border)]",
            )}
          >
            <Upload className="size-5 text-[var(--secondary)]" />
            <span className="text-sm font-medium text-[var(--text-primary)]">
              {item.latest ? t("docs.uploadNew") : t("docs.upload")}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {item.rules.fileTypes.join(", ")} · max {item.rules.maxSizeMb} MB
            </span>
          </button>
        )}
        {fieldError("file") && (
          <p className="text-xs text-[#8A2A22]">{fieldError("file")}</p>
        )}
      </div>

      {/* Only fields the rules ask for */}
      {hasExtraFields && (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
          {item.rules.documentNumber !== "NONE" && (
            <div className="space-y-1.5">
              <Label htmlFor="doc-documentNumber">Document number (optional)</Label>
              <Input
                id="doc-documentNumber"
                dir="ltr"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                aria-invalid={Boolean(fieldError("documentNumber"))}
                className="min-h-[44px] border-[var(--field-border)]"
              />
              {fieldError("documentNumber") && (
                <p className="text-xs text-[#8A2A22]">{fieldError("documentNumber")}</p>
              )}
            </div>
          )}

          {item.rules.issueDate !== "NONE" && (
            <div className="space-y-1.5">
              <Label htmlFor="doc-issueDate">Issue date (optional)</Label>
              <Input
                id="doc-issueDate"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                aria-invalid={Boolean(fieldError("issueDate"))}
                className="min-h-[44px] border-[var(--field-border)]"
              />
              {fieldError("issueDate") && (
                <p className="text-xs text-[#8A2A22]">{fieldError("issueDate")}</p>
              )}
            </div>
          )}

          {item.rules.expiryRule !== "NONE" && (
            <div className="space-y-1.5">
              <Label htmlFor="doc-expiryDate">
                Expiry date{item.rules.expiryRule === "OPTIONAL" ? " (optional)" : ""}
              </Label>
              <Input
                id="doc-expiryDate"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                aria-invalid={Boolean(fieldError("expiryDate"))}
                className="min-h-[44px] border-[var(--field-border)]"
              />
              {fieldError("expiryDate") && (
                <p className="text-xs text-[#8A2A22]">{fieldError("expiryDate")}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sticky Cancel & Upload */}
      <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] lg:bottom-0 inset-x-0 lg:start-(--vendor-rail-width) z-20 bg-[var(--surface)] border-t border-[var(--border)] px-4 py-3">
        <div className="max-w-[720px] mx-auto flex items-center gap-3 lg:max-w-5xl lg:px-3">
          <Button
            asChild
            variant="outline"
            className="min-h-[48px] flex-1 border-[var(--field-border)] text-[var(--text-primary)] font-semibold"
          >
            <Link href="/vendor/account/documents">{t("common.cancel")}</Link>
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] flex-1 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold text-base"
          >
            {item.latest ? t("docs.uploadNew") : t("docs.upload")}
          </Button>
        </div>
      </div>
    </form>
  );
}
