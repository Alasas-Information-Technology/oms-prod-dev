"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Download,
  FileUp,
  Globe2,
  Lock,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { DocumentScanningModal } from "@/components/intake/DocumentScanningModal";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  COUNTRY_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  RELIGION_OPTIONS,
  SALUTATION_OPTIONS,
  type SelectOption,
} from "@/lib/intake/options";
import { calculateAgeYears, validateVendorForm } from "@/lib/intake/validation";
import { titleCaseName } from "@/lib/intake/labels";

export interface OcrChip {
  field: string;
  label: string;
  value: string;
  confidence: number;
  source: string;
}

interface UploadedFile {
  fileId: string;
  docTypeCode: string;
  requirementCode: string | null;
  originalFilename: string;
  extractStatus?: string | null;
}

const EMERGENCY_RELATION_OPTIONS: SelectOption[] = [
  { value: "Father", label: "Father" },
  { value: "Mother", label: "Mother" },
  { value: "Spouse", label: "Spouse" },
  { value: "Brother", label: "Brother" },
  { value: "Sister", label: "Sister" },
  { value: "Son", label: "Son" },
  { value: "Daughter", label: "Daughter" },
  { value: "Friend", label: "Friend" },
  { value: "Other", label: "Other" },
];

const STEPS = [
  { id: 1, title: "Personal" },
  { id: 2, title: "Work at DIEZ" },
  { id: 3, title: "Contact & education" },
  { id: 4, title: "IDs" },
  { id: 5, title: "Other documents" },
  { id: 6, title: "Check & submit" },
] as const;

const OTHER_DOCS_CHECKLIST = [
  { code: "PHOTO", label: "Passport-size photo", note: "White background, face centred, formal attire.", rule: "ALWAYS" },
  { code: "EMPLOYMENT_CONTRACT", label: "Employment contract", note: "Signed copy from vendor.", rule: "ALWAYS" },
  { code: "EDUCATION_CERTIFICATE", label: "Educational certificate(s)", note: "Original attested copy.", rule: "ALWAYS" },
  { code: "POLICE_CLEARANCE", label: "Police clearance certificate", note: "Copy issued within 6 months.", rule: "ALWAYS" },
  { code: "MARRIAGE_CERTIFICATE", label: "Marriage certificate", note: "Attested copy (if married).", rule: "IF_MARRIED" },
  { code: "PERSONAL_INFO_FORM", label: "Signed Personal Information Form", note: "Download below, sign, and upload.", rule: "ALWAYS" },
];

interface VendorEmployeeFormProps {
  token: string;
  submissionId?: string;
}

export function VendorEmployeeForm({ token, submissionId: initialId }: VendorEmployeeFormProps) {
  const router = useRouter();
  const [subId, setSubId] = useState<string | null>(initialId || null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [started, setStarted] = useState(Boolean(initialId));
  const [step, setStep] = useState(1);
  const [status, setStatus] = useState("DRAFT");
  const [decisionNote, setDecisionNote] = useState<string | null>(null);
  const [savedTime, setSavedTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<OcrChip[]>([]);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);

  // Start from documents inputs
  const [startPassport, setStartPassport] = useState<File | null>(null);
  const [startSecondary, setStartSecondary] = useState<File | null>(null);
  const [isScanningDocs, setIsScanningDocs] = useState(false);

  const [form, setForm] = useState<Record<string, string | boolean>>({
    title_code: "MR",
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "M",
    date_of_birth: "",
    nationality_code: "",
    marital_status: "SINGLE",
    religion_code: "",
    religion_other: "",
    location_type: "ONSHORE",
    deployment_date: "",
    contract_end_date: "",
    business_unit_text: "",
    department_text: "",
    section_text: "",
    job_title_vendor: "",
    supervisor_text: "",
    work_email: "",
    work_mobile: "",
    work_phone: "",
    personal_email: "",
    emergency_name: "",
    emergency_relation: "",
    emergency_mobile: "",
    education_level: "",
    university_name: "",
    education_completion_date: "",
    passport_number: "",
    passport_country_code: "",
    passport_expiry: "",
    eid_number: "",
    eid_expiry: "",
    visa_number: "",
    visa_expiry: "",
    national_id_number: "",
    national_id_country_code: "",
    national_id_expiry: "",
  });

  const locked = !["DRAFT", "SENT_BACK"].includes(status);
  const isOffshore = String(form.location_type || "ONSHORE").toUpperCase() === "OFFSHORE";
  const isUaeNat = ["AE", "ARE", "UAE"].includes(String(form.nationality_code || "").toUpperCase());
  const ageYears = calculateAgeYears(String(form.date_of_birth || ""));

  const hydrate = useCallback((d: Record<string, unknown>) => {
    setStatus(String(d.status || "DRAFT"));
    setDecisionNote(d.decision_note ? String(d.decision_note) : null);
    setFiles(Array.isArray(d.files) ? (d.files as UploadedFile[]) : []);
    setForm((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(prev)) {
        if (d[k] !== undefined && d[k] !== null) {
          if (typeof prev[k] === "boolean") next[k] = Boolean(d[k]);
          else {
            const val = String(d[k]);
            next[k] = k.endsWith("_date") || k.endsWith("_expiry") || k === "date_of_birth"
              ? val.slice(0, 10)
              : val;
          }
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!initialId) return;
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`/api/intake/vendor/submissions/${encodeURIComponent(initialId)}`);
        if (!res.ok) {
          if (!cancelled) setError("Could not load this employee entry.");
          return;
        }
        const data = (await res.json()) as Record<string, unknown>;
        if (!cancelled) hydrate(data);
      } catch {
        if (!cancelled) setError("Could not reach the server.");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [initialId, hydrate]);

  const setField = (key: string, val: string | boolean, titleCase = false) => {
    setForm((prev) => ({
      ...prev,
      [key]: titleCase && typeof val === "string" ? titleCaseName(val) : val,
    }));
  };

  const persistDraft = async (override?: Record<string, unknown>) => {
    if (locked) return subId;
    setSaving(true);
    setError("");
    const payload: Record<string, unknown> = { ...form, ...(override || {}) };
    if (payload.first_name || payload.last_name) {
      payload.full_name = [payload.first_name, payload.middle_name, payload.last_name]
        .filter(Boolean)
        .join(" ");
    }
    try {
      let id = subId;
      if (!id) {
        const res = await fetch("/api/intake/vendor/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not save draft.");
        const d = (await res.json()) as Record<string, unknown>;
        id = String(d.submission_id);
        setSubId(id);
      } else {
        const res = await fetch(`/api/intake/vendor/submissions/${encodeURIComponent(id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Could not save draft.");
      }
      const now = new Date();
      setSavedTime(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`);
      return id;
    } catch {
      setError("Could not save your changes. Check your connection.");
      return subId;
    } finally {
      setSaving(false);
    }
  };

  const startFromDocs = async () => {
    if (!startPassport && !startSecondary) {
      setError("Upload a passport or ID document to start.");
      return;
    }
    setBusy(true);
    setIsScanningDocs(true);
    setError("");
    try {
      const fd = new FormData();
      if (startPassport) fd.append("passport", startPassport);
      if (startSecondary) fd.append("emiratesId", startSecondary);
      const res = await fetch("/api/intake/vendor/start-from-documents", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Could not read documents.");
      const data = await res.json();
      setSubId(data.submissionId);
      setSuggestions(data.suggestions ?? []);
      setWarnings(data.warnings ?? []);
      setFiles((data.files ?? []).map((f: { fileId: string; docTypeCode: string; status: string }) => ({
        fileId: f.fileId,
        docTypeCode: f.docTypeCode,
        requirementCode: f.docTypeCode,
        originalFilename: `${f.docTypeCode.toLowerCase()}.png`,
        extractStatus: f.status,
      })));
      setStarted(true);
      toast.success("Draft created from your documents.");
    } catch {
      setError("Could not start from documents. You can type everything instead.");
    } finally {
      setBusy(false);
      setIsScanningDocs(false);
    }
  };

  const uploadDoc = async (docTypeCode: string, file: File) => {
    const id = await persistDraft();
    if (!id) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("docTypeCode", docTypeCode);
      fd.append("requirementCode", docTypeCode);
      const res = await fetch(`/api/intake/vendor/submissions/${encodeURIComponent(id)}/files`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        toast.error("Could not upload file.");
        return;
      }
      const d = await res.json();
      setFiles((prev) => [
        ...prev,
        { fileId: d.fileId, docTypeCode, requirementCode: docTypeCode, originalFilename: file.name, extractStatus: d.extract?.status },
      ]);
      if (Array.isArray(d.extract?.suggestions) && d.extract.suggestions.length > 0) {
        setSuggestions((prev) => [...prev, ...d.extract.suggestions]);
      }
      if (d.extract?.warning) setWarnings((prev) => [...prev, d.extract.warning]);
      toast.success(`Uploaded ${file.name}.`);
    } finally {
      setBusy(false);
    }
  };

  const applySuggestion = (chip: OcrChip) => {
    const isName = ["first_name", "middle_name", "last_name"].includes(chip.field);
    setField(chip.field, chip.value, isName);
    setSuggestions((prev) => prev.filter((c) => !(c.field === chip.field && c.value === chip.value)));
  };

  const applyAllSuggestions = () => {
    if (suggestions.length === 0) return;
    setForm((prev) => {
      const next = { ...prev };
      for (const chip of suggestions) {
        next[chip.field] = ["first_name", "middle_name", "last_name"].includes(chip.field)
          ? titleCaseName(chip.value)
          : chip.value;
      }
      return next;
    });
    const count = suggestions.length;
    setSuggestions([]);
    toast.success(`Applied ${count} document ${count === 1 ? "suggestion" : "suggestions"}.`);
  };

  const ignoreSuggestion = (chip: OcrChip) => {
    setSuggestions((prev) => prev.filter((c) => !(c.field === chip.field && c.value === chip.value)));
  };

  const deleteDraft = async () => {
    if (!subId || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/intake/vendor/submissions/${encodeURIComponent(subId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.error?.message || j?.message || "Could not delete this draft.");
        return;
      }
      toast.success("Draft deleted.");
      router.push(`/intake/${encodeURIComponent(token)}/employees`);
    } catch {
      toast.error("Could not delete this draft. Try again.");
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const goToStep = async (next: number) => {
    if (started && !locked) await persistDraft();
    setStep(Math.max(1, Math.min(6, next)));
  };

  const validation = useMemo(() => validateVendorForm(form), [form]);
  const fieldError = (key: string) =>
    showAllErrors || touched[key] ? validation.errors[key] : undefined;
  const fieldWarning = (key: string) => validation.warnings[key];
  const markTouched = (key: string) =>
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  const submitEntry = async () => {
    setShowAllErrors(true);
    if (Object.keys(validation.errors).length > 0) {
      const first = validation.missing[0];
      if (first) setStep(first.step);
      setError(`Please fix ${Object.keys(validation.errors).length} required/invalid field(s) before submitting.`);
      return;
    }
    const id = await persistDraft();
    if (!id) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/intake/vendor/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id] }),
      });
      const data = await res.json();
      if ((data?.blocked ?? []).length > 0) {
        const errs = (data.blocked[0].errors ?? []).map((e: { message: string }) => e.message);
        setError(`Please complete: ${errs.slice(0, 5).join(" ")}`);
        return;
      }
      setStatus("SUBMITTED");
      toast.success("Submitted for review.");
    } catch {
      setError("Could not submit this entry.");
    } finally {
      setBusy(false);
    }
  };

  const renderChip = (field: string) => {
    const chip = suggestions.find((c) => c.field === field);
    if (!chip) return null;
    return (
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs">
        <span className="inline-flex items-center gap-1 text-foreground">
          <Sparkles className="size-3.5 text-secondary" aria-hidden="true" />
          From {chip.source}: <strong>{chip.value}</strong>
        </span>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => applySuggestion(chip)}>
            Use
          </Button>
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => ignoreSuggestion(chip)}>
            Ignore
          </Button>
        </div>
      </div>
    );
  };

  const renderLabel = (htmlFor: string, label: string, required?: boolean) => (
    <Label htmlFor={htmlFor} className="text-sm">
      {label}
      {required && (
        <>
          <span className="ms-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
          <span className="sr-only"> (Required)</span>
        </>
      )}
    </Label>
  );

  const renderInput = (
    key: string,
    label: string,
    opts?: { type?: string; titleCase?: boolean; required?: boolean; placeholder?: string; hint?: string },
  ) => {
    const errText = fieldError(key);
    const warnText = fieldWarning(key);
    return (
      <div className="space-y-1">
        {renderLabel(`vf-${key}`, label, opts?.required)}
        <Input
          id={`vf-${key}`}
          type={opts?.type || "text"}
          disabled={locked}
          required={opts?.required}
          aria-invalid={Boolean(errText)}
          aria-describedby={errText ? `vf-err-${key}` : warnText ? `vf-warn-${key}` : undefined}
          value={String(form[key] ?? "")}
          placeholder={opts?.placeholder}
          onChange={(e) => setField(key, e.target.value, opts?.titleCase)}
          onBlur={() => markTouched(key)}
          className="min-h-11"
        />
        {opts?.hint && !errText && !warnText && (
          <p className="text-xs text-muted-foreground">{opts.hint}</p>
        )}
        {errText && (
          <p id={`vf-err-${key}`} className="text-xs font-medium text-destructive">{errText}</p>
        )}
        {!errText && warnText && (
          <p id={`vf-warn-${key}`} className="text-xs font-medium text-amber-700 dark:text-amber-400">{warnText}</p>
        )}
        {renderChip(key)}
      </div>
    );
  };

  const renderSelect = (
    key: string,
    label: string,
    options: SelectOption[],
    opts?: { placeholder?: string; required?: boolean },
  ) => {
    const current = String(form[key] ?? "");
    const hasCurrent = !current || options.some((o) => o.value === current);
    const errText = fieldError(key);
    return (
      <div className="space-y-1">
        {renderLabel(`vf-${key}`, label, opts?.required)}
        <Select
          value={current || undefined}
          onValueChange={(value) => {
            setField(key, value);
            markTouched(key);
          }}
          disabled={locked}
        >
          <SelectTrigger id={`vf-${key}`} size="lg" aria-invalid={Boolean(errText)} className="w-full text-sm">
            <SelectValue placeholder={opts?.placeholder || "Select…"} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {!hasCurrent && <SelectItem value={current}>{current}</SelectItem>}
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errText && <p className="text-xs font-medium text-destructive">{errText}</p>}
        {renderChip(key)}
      </div>
    );
  };

  const renderDocSlot = (code: string, label: string, note: string) => {
    const uploaded = files.filter((f) => f.docTypeCode === code || f.requirementCode === code);
    return (
      <div key={code} className="space-y-2 rounded-lg border border-border/70 bg-muted/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">{note}</p>
          </div>
          {uploaded.length > 0 && (
            <Badge tone="success">
              <Check className="size-3" />
              {uploaded.length} uploaded
            </Badge>
          )}
        </div>
        {code === "PERSONAL_INFO_FORM" && subId && (
          <a
            href={`/api/intake/vendor/submissions/${encodeURIComponent(subId)}/form.pdf`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-secondary hover:bg-muted/50 dark:text-primary"
          >
            <Download className="size-3.5" />
            Download to sign (PDF)
          </a>
        )}
        {!locked && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/40">
            <FileUp className="size-3.5" />
            Upload file
            <input
              type="file"
              className="sr-only"
              accept=".pdf,image/png,image/jpeg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadDoc(code, f);
              }}
            />
          </label>
        )}
      </div>
    );
  };

  const missingSummary = validation.missing;
  const totalCheckpoints =
    19 +
    (String(form.religion_code).toUpperCase() === "OTHER" ? 1 : 0) +
    (/(BACHELOR|MASTER|PHD|DOCTOR|DEGREE)/.test(String(form.education_level || "").toUpperCase()) ? 1 : 0) +
    (isOffshore ? 1 : isUaeNat ? 1 : 2);
  const completedCheckpoints = Math.max(0, totalCheckpoints - missingSummary.length);
  const readinessPct = totalCheckpoints > 0 ? Math.min(100, Math.round((completedCheckpoints / totalCheckpoints) * 100)) : 0;

  const fullNameDisplay =
    form.first_name || form.last_name
      ? `${form.first_name} ${form.last_name}`.trim()
      : "New employee";
  const initialsDisplay =
    fullNameDisplay
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "NE";

  const stepDone = (id: number) => !missingSummary.some((m) => m.step === id);
  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (readinessPct / 100) * ringCircumference;

  return (
    <VendorIntakeShell token={token}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <Link
            href={`/intake/${encodeURIComponent(token)}/employees`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to staff list
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold font-display text-foreground">
              <bdi>{fullNameDisplay}</bdi>
            </h1>
            <IntakeStatusBadge kind="entry" code={status} audience="vendor" />
            <Badge tone={isOffshore ? "neutral" : "info"}>
              {isOffshore ? "Offshore" : "Onshore"}
            </Badge>
          </div>
        </div>
        {started && !locked && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
              <span
                className={`size-2 rounded-full ${
                  saving
                    ? "animate-pulse bg-amber-500"
                    : savedTime
                      ? "bg-emerald-500"
                      : "bg-muted-foreground/40"
                }`}
                aria-hidden="true"
              />
              {saving ? "Saving…" : savedTime ? `Saved ${savedTime}` : "Auto-save ready"}
            </span>
            {subId && status === "DRAFT" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-lg border-rose-200 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Delete draft
              </Button>
            )}
          </div>
        )}
      </div>

      {locked && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground">
          <Lock className="size-4 shrink-0" />
          <span>This entry has been submitted and can no longer be edited.</span>
        </div>
      )}

      {status === "SENT_BACK" && decisionNote && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div><strong>Sent back:</strong> {decisionNote}</div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {warnings.length > 0 && (
        <div role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          {warnings[warnings.length - 1]}
        </div>
      )}

      {!started ? (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-secondary/35 bg-card p-5 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary dark:bg-primary/15 dark:text-primary">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold font-display text-foreground">Start from documents (faster)</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Upload passport or Emirates ID / National ID and we&rsquo;ll pre-fill details for you to confirm.
                </p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3">
                <Label htmlFor="start-passport" className="text-xs font-semibold">Passport copy</Label>
                <input id="start-passport" type="file" accept="image/*,.pdf" onChange={(e) => setStartPassport(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-xs" />
              </div>
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3">
                <Label htmlFor="start-secondary" className="text-xs font-semibold">Emirates ID or National ID copy</Label>
                <input id="start-secondary" type="file" accept="image/*,.pdf" onChange={(e) => setStartSecondary(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-xs" />
              </div>
            </div>
            <Button type="button" className="h-11 w-full rounded-lg bg-secondary font-semibold text-white hover:bg-secondary/90" disabled={busy || (!startPassport && !startSecondary)} onClick={() => void startFromDocs()}>
              {busy ? "Reading documents…" : "Start from documents"}
            </Button>
          </div>
          <div className="flex flex-col justify-between space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold font-display text-foreground">Type everything</h2>
              <p className="text-sm text-muted-foreground">
                Complete the 6 short steps manually and upload documents as you go.
              </p>
            </div>
            <Button type="button" variant="outline" className="h-11 w-full rounded-lg font-medium" onClick={() => setStarted(true)}>
              Start blank form
            </Button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_290px] lg:items-start">
          <div className="min-w-0 space-y-4">
            {suggestions.length > 0 && !locked && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-amber-900 dark:text-amber-200">
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  {suggestions.length} {suggestions.length === 1 ? "suggestion" : "suggestions"} found from your documents
                </span>
                <Button type="button" size="sm" className="h-8 rounded-lg bg-secondary font-semibold text-white hover:bg-secondary/90" onClick={applyAllSuggestions}>
                  Accept all
                </Button>
              </div>
            )}

            {/* 6-step completion rail */}
            <nav aria-label="Form steps" className="flex flex-wrap gap-1.5 rounded-xl border border-border/70 bg-card p-2 shadow-xs">
              {STEPS.map((s) => {
                const done = s.id < 6 && stepDone(s.id);
                const active = step === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => void goToStep(s.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? "border-secondary bg-secondary text-white shadow-xs dark:border-primary dark:bg-primary dark:text-secondary"
                        : done
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/15 dark:text-emerald-300"
                          : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    {done && !active ? (
                      <Check className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="tabular-nums opacity-80">{s.id}.</span>
                    )}
                    <span>{s.title}</span>
                  </button>
                );
              })}
            </nav>

            <section
              key={step}
              className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs animate-in fade-in-30 slide-in-from-right-2 duration-200 motion-reduce:animate-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                <div>
                  <h2 className="text-base font-semibold font-display text-foreground">
                    {step}. {STEPS[step - 1].title}
                  </h2>
                  {step < 6 && (
                    <p className="text-xs text-muted-foreground">Fields marked * are required.</p>
                  )}
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Step {step} of 6
                </span>
              </div>

              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {renderSelect("title_code", "Salutation", SALUTATION_OPTIONS, { required: true, placeholder: "Select salutation…" })}
                  {renderInput("first_name", "First name", { titleCase: true, required: true, placeholder: "e.g. Tariq" })}
                  {renderInput("middle_name", "Middle name", { titleCase: true })}
                  {renderInput("last_name", "Last name", { titleCase: true, required: true, placeholder: "e.g. Al-Mansoori" })}
                  {renderSelect("gender", "Gender", GENDER_OPTIONS, { required: true, placeholder: "Select gender…" })}
                  {renderInput("date_of_birth", "Date of birth", {
                    type: "date",
                    required: true,
                    hint: ageYears !== null && ageYears >= 0 ? `${ageYears} years` : undefined,
                  })}
                  {renderSelect("nationality_code", "Nationality", COUNTRY_OPTIONS, { required: true, placeholder: "Select country…" })}
                  {renderSelect("marital_status", "Marital status", MARITAL_STATUS_OPTIONS, { required: true, placeholder: "Select status…" })}
                  {renderSelect("religion_code", "Religion", RELIGION_OPTIONS, { required: true, placeholder: "Select religion…" })}
                  {String(form.religion_code || "").toUpperCase() === "OTHER" &&
                    renderInput("religion_other", "Please specify religion", { required: true })}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  {/* Onshore vs Offshore choice cards */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      Onshore or offshore
                      <span className="ms-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
                      <span className="sr-only"> (Required)</span>
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Onshore or offshore">
                      <button
                        type="button"
                        disabled={locked}
                        role="radio"
                        aria-checked={!isOffshore}
                        onClick={() => setField("location_type", "ONSHORE")}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-start transition-all cursor-pointer ${
                          !isOffshore
                            ? "border-secondary bg-secondary/8 ring-1 ring-secondary/25 dark:border-primary dark:bg-primary/10"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${!isOffshore ? "bg-secondary text-white dark:bg-primary dark:text-secondary" : "bg-muted text-muted-foreground"}`}>
                          <Building2 className="size-4.5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">Onshore</p>
                          <p className="text-xs text-muted-foreground">Works in the UAE, has an Emirates ID</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={locked}
                        role="radio"
                        aria-checked={isOffshore}
                        onClick={() => setField("location_type", "OFFSHORE")}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-start transition-all cursor-pointer ${
                          isOffshore
                            ? "border-secondary bg-secondary/8 ring-1 ring-secondary/25 dark:border-primary dark:bg-primary/10"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${isOffshore ? "bg-secondary text-white dark:bg-primary dark:text-secondary" : "bg-muted text-muted-foreground"}`}>
                          <Globe2 className="size-4.5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">Offshore</p>
                          <p className="text-xs text-muted-foreground">Works outside the UAE</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {renderInput("deployment_date", "Date of joining", { type: "date", required: true })}
                    {renderInput("contract_end_date", "Contract end date", { type: "date" })}
                    {renderInput("business_unit_text", "Business unit", { required: true })}
                    {renderInput("department_text", "Department", { required: true })}
                    {renderInput("section_text", "Section")}
                    {renderInput("job_title_vendor", "Position", { required: true })}
                    {renderInput("supervisor_text", "Reporting line")}
                    {renderInput("work_email", "Work email", { type: "email" })}
                    {renderInput("work_mobile", "Work mobile")}
                    {renderInput("work_phone", "Work phone")}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {renderInput("personal_email", "Personal email", { type: "email", required: true })}
                  {renderInput("emergency_name", "Emergency contact name", { titleCase: true, required: true })}
                  {renderSelect("emergency_relation", "Emergency contact relation", EMERGENCY_RELATION_OPTIONS, { required: true, placeholder: "Select relation…" })}
                  {renderInput("emergency_mobile", "Emergency contact mobile", { required: true })}
                  {renderSelect("education_level", "Highest qualification", EDUCATION_LEVEL_OPTIONS, { required: true, placeholder: "Select qualification…" })}
                  {/(BACHELOR|MASTER|PHD|DOCTOR|DEGREE)/.test(String(form.education_level || "").toUpperCase()) &&
                    renderInput("university_name", "University", { required: true })}
                  {renderInput("education_completion_date", "Education completion date", { type: "date", required: true })}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-foreground">Passport</h3>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {renderInput("passport_number", "Passport number", { required: true })}
                      {renderSelect("passport_country_code", "Issuing country", COUNTRY_OPTIONS, { placeholder: "Select country…" })}
                      {renderInput("passport_expiry", "Passport expiry", { type: "date" })}
                    </div>
                    {renderDocSlot("PASSPORT", "Passport copy", "Clear colour copy of the photo page.")}
                  </div>

                  {!isOffshore ? (
                    <div className="space-y-3 border-t border-border/50 pt-4">
                      <h3 className="text-sm font-semibold text-foreground">Emirates ID</h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {renderInput("eid_number", "Emirates ID number", { required: true, placeholder: "784-YYYY-NNNNNNN-N" })}
                        {renderInput("eid_expiry", "Emirates ID expiry", { type: "date" })}
                      </div>
                      {renderDocSlot("EMIRATES_ID", "Emirates ID (front and back)", "Upload both front and back sides.")}
                      {!isUaeNat && (
                        <div className="space-y-3 border-t border-border/50 pt-4">
                          <h3 className="text-sm font-semibold text-foreground">Residence visa</h3>
                          <div className="grid gap-4 sm:grid-cols-2">
                            {renderInput("visa_number", "Residence visa number", { required: true })}
                            {renderInput("visa_expiry", "Residence visa expiry", { type: "date" })}
                          </div>
                          {renderDocSlot("RESIDENCY_VISA", "Residency visa copy", "Required for onshore non-UAE nationals.")}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-border/50 pt-4">
                      <h3 className="text-sm font-semibold text-foreground">National ID</h3>
                      <div className="grid gap-4 sm:grid-cols-3">
                        {renderInput("national_id_number", "National ID number", { required: true })}
                        {renderSelect("national_id_country_code", "Issuing country", COUNTRY_OPTIONS, { placeholder: "Select country…" })}
                        {renderInput("national_id_expiry", "Expiry date (if any)", { type: "date" })}
                      </div>
                      {renderDocSlot("NATIONAL_ID", "National ID copy", "Required for offshore staff.")}
                      <div className="space-y-3 border-t border-border/50 pt-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Emirates ID (optional for offshore)
                        </h3>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {renderInput("eid_number", "Emirates ID number")}
                          {renderInput("eid_expiry", "Emirates ID expiry", { type: "date" })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  {OTHER_DOCS_CHECKLIST.filter(
                    (d) => d.rule === "ALWAYS" || (d.rule === "IF_MARRIED" && String(form.marital_status).toUpperCase() === "MARRIED"),
                  ).map((item) => renderDocSlot(item.code, item.label, item.note))}
                </div>
              )}

              {step === 6 && (
                <div className="space-y-4">
                  {missingSummary.length > 0 ? (
                    <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
                      <p className="font-medium text-amber-900 dark:text-amber-200">
                        Still missing before you can submit:
                      </p>
                      <ul className="space-y-1 text-xs">
                        {missingSummary.map((m) => (
                          <li key={m.field}>
                            <button
                              type="button"
                              onClick={() => void goToStep(m.step)}
                              className="text-amber-900 underline underline-offset-2 dark:text-amber-200 cursor-pointer"
                            >
                              Step {m.step}: {m.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                      All required details look ready. Submit when you&rsquo;re done.
                    </div>
                  )}

                  {!locked && (
                    <div className="flex flex-wrap gap-3">
                      <Button type="button" className="h-11 rounded-lg bg-emerald-600 font-semibold text-white hover:bg-emerald-700" disabled={busy} onClick={() => void submitEntry()}>
                        <Send className="size-4" />
                        Submit for review
                      </Button>
                      <Button type="button" variant="outline" className="h-11 rounded-lg" asChild>
                        <Link href={`/intake/${encodeURIComponent(token)}/employees`}>
                          Save and finish later
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </section>

            <div className="flex items-center justify-between gap-3">
              <Button type="button" variant="outline" className="h-10 rounded-lg" disabled={step === 1} onClick={() => void goToStep(step - 1)}>
                <ArrowLeft className="size-4" />
                Back
              </Button>
              {step < 6 && (
                <Button type="button" className="h-10 rounded-lg bg-secondary font-semibold text-white hover:bg-secondary/90" onClick={() => void goToStep(step + 1)}>
                  Next
                  <ArrowRight className="size-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Sticky Live Readiness Rail */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="space-y-4 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="relative flex size-16 shrink-0 items-center justify-center">
                  <svg className="-rotate-90" width={68} height={68} aria-hidden="true">
                    <circle cx={34} cy={34} r={ringRadius} fill="none" stroke="currentColor" strokeWidth={6} className="text-muted" />
                    <circle
                      cx={34}
                      cy={34}
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={6}
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className={`${
                        readinessPct >= 100
                          ? "text-emerald-500"
                          : readinessPct >= 50
                            ? "text-sky-500"
                            : "text-amber-500"
                      } transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none`}
                    />
                  </svg>
                  <span className="absolute text-xs font-bold tabular-nums text-foreground">{readinessPct}%</span>
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-semibold font-display text-foreground">
                    <bdi>{fullNameDisplay}</bdi>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isOffshore ? "Offshore" : "Onshore"}
                    {ageYears !== null && ageYears >= 0 ? ` · ${ageYears} yrs` : ""}
                  </p>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {completedCheckpoints}/{totalCheckpoints} required fields
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-muted-foreground">
                  <span className="flex size-6 items-center justify-center rounded-full bg-secondary/10 text-[10px] font-bold text-secondary dark:text-primary">
                    {initialsDisplay}
                  </span>
                  Documents uploaded
                </span>
                <span className="font-bold tabular-nums text-foreground">{files.length}</span>
              </div>

              <div className="space-y-2 border-t border-border/50 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {missingSummary.length > 0 ? `Still needed (${missingSummary.length})` : "Ready to submit"}
                </p>
                {missingSummary.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    <Check className="size-3.5" />
                    Everything required is filled in.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {missingSummary.slice(0, 6).map((m) => (
                      <li key={m.field}>
                        <button
                          type="button"
                          onClick={() => void goToStep(m.step)}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-start text-xs text-amber-800 transition-colors hover:bg-amber-500/10 dark:text-amber-300 cursor-pointer"
                        >
                          <span className="truncate">{m.label}</span>
                          <span className="shrink-0 font-mono text-[10px] opacity-75">Step {m.step}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete draft employee?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong className="text-foreground">{fullNameDisplay}</strong> and any uploaded files attached to it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} onClick={() => void deleteDraft()} className="rounded-lg bg-rose-600 text-white hover:bg-rose-700">
              {deleting ? "Deleting…" : "Delete draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DocumentScanningModal
        open={isScanningDocs}
        files={[
          ...(startPassport ? [{ label: "Passport", name: startPassport.name }] : []),
          ...(startSecondary ? [{ label: "ID", name: startSecondary.name }] : []),
        ]}
      />
    </VendorIntakeShell>
  );
}
