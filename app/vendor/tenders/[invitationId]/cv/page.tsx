"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVendorInvitationDetail,
  replaceVendorCandidate,
  uploadVendorCandidate,
} from "@/lib/sourcing/api";
import type { VendorInvitationDetail } from "@/lib/sourcing/types";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

type FieldKey =
  | "file"
  | "fullName"
  | "nationalityCode"
  | "email"
  | "mobile";

interface ErrorEntry {
  id: string;
  field: FieldKey | "form";
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function SendCvInner() {
  const params = useParams<{ invitationId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const invitationId = params.invitationId;
  const replaceId = searchParams.get("replace");
  const { lang, t } = useVendorPortal();

  const [detail, setDetail] = React.useState<VendorInvitationDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  const [file, setFile] = React.useState<File | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [nationalityCode, setNationalityCode] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [mobile, setMobile] = React.useState("");
  const [residenceCode, setResidenceCode] = React.useState("");
  const [yearsExperience, setYearsExperience] = React.useState("");
  const [noticePeriodDays, setNoticePeriodDays] = React.useState("");
  const [earliestStartDate, setEarliestStartDate] = React.useState("");

  const [errors, setErrors] = React.useState<ErrorEntry[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const errorSummaryRef = React.useRef<HTMLDivElement>(null);
  const prefilledRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getVendorInvitationDetail(invitationId);
        if (cancelled) return;
        setDetail(res);
        if (replaceId && !prefilledRef.current) {
          prefilledRef.current = true;
          const existing = res.candidates.find((c) => c.candidateId === replaceId);
          if (existing) {
            setFullName(existing.fullName);
            if (existing.nationalityCode) {
              setNationalityCode(existing.nationalityCode);
            }
          }
          setEmail("");
          setMobile("");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invitationId, replaceId, lang]);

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
    if (!next || !detail) return;
    const allowed = detail.limits.fileTypes.map((ft) => ft.toLowerCase());
    const ext = next.name.split(".").pop()?.toLowerCase() ?? "";
    const maxBytes = detail.limits.maxSizeMb * 1024 * 1024;
    const nextErrors = errors.filter((e) => e.field !== "file");
    if (allowed.length > 0 && !allowed.includes(ext)) {
      nextErrors.unshift({
        id: "cv-file",
        field: "file",
        message: `Allowed file types: ${detail.limits.fileTypes.join(", ")}.`,
      });
    } else if (next.size > maxBytes) {
      nextErrors.unshift({
        id: "cv-file",
        field: "file",
        message: `File must be ${detail.limits.maxSizeMb} MB or smaller.`,
      });
    }
    setErrors(nextErrors);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ErrorEntry[] = [];
    const limits = detail?.limits ?? {
      cvRemaining: 1,
      fileTypes: ["PDF", "DOCX"],
      maxSizeMb: 5,
    };

    if (!file) {
      nextErrors.push({ id: "cv-file-btn", field: "file", message: "CV file is required." });
    } else {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const allowed = limits.fileTypes.map((ft) => ft.toLowerCase());
      if (allowed.length > 0 && !allowed.includes(ext)) {
        nextErrors.push({
          id: "cv-file-btn",
          field: "file",
          message: `Allowed file types: ${limits.fileTypes.join(", ")}.`,
        });
      } else if (file.size > limits.maxSizeMb * 1024 * 1024) {
        nextErrors.push({
          id: "cv-file-btn",
          field: "file",
          message: `File must be ${limits.maxSizeMb} MB or smaller.`,
        });
      }
    }

    if (!fullName.trim()) {
      nextErrors.push({ id: "cv-fullName", field: "fullName", message: "Full name is required." });
    }
    if (!nationalityCode) {
      nextErrors.push({
        id: "cv-nationalityCode",
        field: "nationalityCode",
        message: "Nationality is required.",
      });
    }
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      nextErrors.push({
        id: "cv-email",
        field: "email",
        message: "Enter a valid email address.",
      });
    }
    if (!mobile.trim()) {
      nextErrors.push({
        id: "cv-mobile",
        field: "mobile",
        message: "Mobile number is required.",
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
      const payload = {
        fullName: fullName.trim(),
        nationalityCode,
        email: email.trim(),
        mobile: mobile.trim(),
        residenceCode: residenceCode || undefined,
        yearsExperience: yearsExperience ? Number(yearsExperience) : undefined,
        noticePeriodDays: noticePeriodDays ? Number(noticePeriodDays) : undefined,
        earliestStartDate: earliestStartDate || undefined,
      };
      formData.append("data", JSON.stringify(payload));
      formData.append("fullName", payload.fullName);
      formData.append("nationalityCode", payload.nationalityCode);
      formData.append("email", payload.email);
      formData.append("mobile", payload.mobile);
      if (payload.residenceCode) formData.append("residenceCode", payload.residenceCode);
      if (payload.yearsExperience != null) {
        formData.append("yearsExperience", String(payload.yearsExperience));
      }
      if (payload.noticePeriodDays != null) {
        formData.append("noticePeriodDays", String(payload.noticePeriodDays));
      }
      if (payload.earliestStartDate) {
        formData.append("earliestStartDate", payload.earliestStartDate);
      }

      const result = replaceId
        ? await replaceVendorCandidate(replaceId, formData)
        : await uploadVendorCandidate(invitationId, formData);

      router.push(
        `/vendor/tenders/${invitationId}?sent=${encodeURIComponent(result.candidateRef)}`,
      );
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
                ? "cv-file-btn"
                : f === "fullName" ||
                    f === "nationalityCode" ||
                    f === "email" ||
                    f === "mobile"
                  ? `cv-${f}`
                  : "cv-form";
            return {
              id,
              field: f,
              message: fe.message || body?.message || "Invalid value.",
            };
          }),
        );
      } else {
        const msg =
          body?.message ||
          apiErr?.message ||
          "Could not send CV. Please check your input and try again.";
        const code = body?.code;
        setErrors([
          {
            id: "cv-file-btn",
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
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-[12px]" />
        <Skeleton className="h-64 w-full rounded-[12px]" />
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5 pb-24">
      <div className="flex items-center gap-2">
        <Link
          href={`/vendor/tenders/${invitationId}`}
          aria-label={t("nav.tenders")}
          className="size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
          {replaceId ? t("tender.replace") : t("tender.sendCv")}
        </h1>
      </div>

      {/* Error summary */}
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

      {/* File upload card */}
      <div className="space-y-2">
        <Label htmlFor="cv-file-btn">{t("cv.file")}</Label>
        <input
          ref={fileInputRef}
          id="cv-file"
          type="file"
          className="sr-only"
          accept={detail?.limits.fileTypes.map((ft) => `.${ft.toLowerCase()}`).join(",")}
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
              id="cv-file-btn"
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
            id="cv-file-btn"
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
              {t("cv.file")}
            </span>
            {detail && (
              <span className="text-xs text-[var(--text-secondary)]">
                {detail.limits.fileTypes.join(", ")} · max {detail.limits.maxSizeMb} MB
              </span>
            )}
          </button>
        )}
        {fieldError("file") && (
          <p className="text-xs text-[#8A2A22]">{fieldError("file")}</p>
        )}
      </div>

      {/* Candidate fields (R22) */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="cv-fullName">Full name</Label>
          <Input
            id="cv-fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(fieldError("fullName"))}
            className="min-h-[44px] border-[var(--field-border)]"
          />
          {fieldError("fullName") && (
            <p className="text-xs text-[#8A2A22]">{fieldError("fullName")}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cv-nationalityCode">Nationality</Label>
          <select
            id="cv-nationalityCode"
            value={nationalityCode}
            onChange={(e) => setNationalityCode(e.target.value)}
            aria-invalid={Boolean(fieldError("nationalityCode"))}
            className="w-full min-h-[44px] rounded-md border border-[var(--field-border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="">Select nationality</option>
            {detail?.nationalities.map((n) => (
              <option key={n.code} value={n.code}>
                {n.name}
              </option>
            ))}
          </select>
          {fieldError("nationalityCode") && (
            <p className="text-xs text-[#8A2A22]">{fieldError("nationalityCode")}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cv-email">Email</Label>
          <Input
            id="cv-email"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldError("email"))}
            aria-describedby="cv-email-help"
            className="min-h-[44px] border-[var(--field-border)]"
          />
          <p id="cv-email-help" className="text-xs text-[var(--text-secondary)]">
            {t("cv.hashHelp")}
          </p>
          {fieldError("email") && (
            <p className="text-xs text-[#8A2A22]">{fieldError("email")}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cv-mobile">Mobile</Label>
          <Input
            id="cv-mobile"
            type="tel"
            dir="ltr"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            aria-invalid={Boolean(fieldError("mobile"))}
            aria-describedby="cv-mobile-help"
            className="min-h-[44px] border-[var(--field-border)]"
          />
          <p id="cv-mobile-help" className="text-xs text-[var(--text-secondary)]">
            {t("cv.hashHelp")}
          </p>
          {fieldError("mobile") && (
            <p className="text-xs text-[#8A2A22]">{fieldError("mobile")}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cv-residenceCode">Residence country (optional)</Label>
          <select
            id="cv-residenceCode"
            value={residenceCode}
            onChange={(e) => setResidenceCode(e.target.value)}
            className="w-full min-h-[44px] rounded-md border border-[var(--field-border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="">Select country</option>
            {detail?.nationalities.map((n) => (
              <option key={n.code} value={n.code}>
                {n.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="cv-yearsExperience">Years of experience</Label>
            <Input
              id="cv-yearsExperience"
              type="number"
              min={0}
              max={60}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="min-h-[44px] border-[var(--field-border)]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cv-noticePeriodDays">Notice period (days)</Label>
            <Input
              id="cv-noticePeriodDays"
              type="number"
              min={0}
              max={365}
              value={noticePeriodDays}
              onChange={(e) => setNoticePeriodDays(e.target.value)}
              className="min-h-[44px] border-[var(--field-border)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cv-earliestStartDate">Earliest start date</Label>
          <Input
            id="cv-earliestStartDate"
            type="date"
            value={earliestStartDate}
            onChange={(e) => setEarliestStartDate(e.target.value)}
            className="min-h-[44px] border-[var(--field-border)]"
          />
        </div>
      </div>

      {/* Sticky bottom bar: Cancel and Send CV */}
      <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] lg:bottom-0 inset-x-0 lg:start-56 z-20 bg-[var(--surface)] border-t border-[var(--border)] px-4 py-3">
        <div className="max-w-[720px] mx-auto flex items-center gap-3">
          <Button
            asChild
            variant="outline"
            className="min-h-[48px] flex-1 border-[var(--field-border)] text-[var(--text-primary)] font-semibold"
          >
            <Link href={`/vendor/tenders/${invitationId}`}>
              {t("common.cancel")}
            </Link>
          </Button>
          <Button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] flex-1 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold text-base"
          >
            {t("tender.sendCv")}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function VendorSendCvPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-48 w-full rounded-[12px]" />}>
      <SendCvInner />
    </React.Suspense>
  );
}
