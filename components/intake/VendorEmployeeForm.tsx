"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileUp,
  Lock,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

const STEPS = [
  { id: 1, title: "Personal" },
  { id: 2, title: "Contact" },
  { id: 3, title: "Relative in DIEZ" },
  { id: 4, title: "Education" },
  { id: 5, title: "Work at DIEZ" },
  { id: 6, title: "IDs" },
  { id: 7, title: "Documents" },
  { id: 8, title: "Check and submit" },
] as const;

const CHECKLIST = [
  { code: "PHOTO", label: "Passport-size photo", note: "White background, face centred, no sunglasses." },
  { code: "PASSPORT", label: "Passport copy", note: "Clear photo page with at least 6 months validity." },
  { code: "EMIRATES_ID", label: "Emirates ID (front and back)", note: "Upload both front and back sides." },
  { code: "RESIDENCY_VISA", label: "Residency visa", note: "Required unless UAE national." },
  { code: "EMPLOYMENT_CONTRACT", label: "Employment contract", note: "Signed copy from vendor." },
  { code: "EDUCATION_CERTIFICATE", label: "Education certificate", note: "Attested copy for degree holders." },
  { code: "POLICE_CLEARANCE", label: "Police clearance", note: "Issued within the last 6 months." },
  { code: "MARRIAGE_CERTIFICATE", label: "Marriage certificate", note: "Required if married." },
  { code: "PERSONAL_INFO_FORM", label: "Signed Personal Information Form", note: "Download below, have the employee sign it, then upload." },
];

interface VendorEmployeeFormProps {
  token: string;
  submissionId?: string;
}

export function VendorEmployeeForm({ token, submissionId: initialId }: VendorEmployeeFormProps) {
  const [subId, setSubId] = useState<string | null>(initialId || null);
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

  // Start from documents inputs
  const [startPassport, setStartPassport] = useState<File | null>(null);
  const [startEid, setStartEid] = useState<File | null>(null);

  // Form fields (section 2a)
  const [form, setForm] = useState<Record<string, string | boolean>>({
    title_code: "MR",
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "M",
    date_of_birth: "",
    nationality_code: "",
    marital_status: "SINGLE",
    marriage_date: "",
    religion_code: "",
    place_of_birth: "",
    country_of_birth_code: "",
    father_name: "",
    mother_name: "",
    mobile: "",
    personal_email: "",
    work_mobile: "",
    work_phone: "",
    work_email: "",
    emergency_name: "",
    emergency_relation: "",
    emergency_mobile: "",
    emergency_emirate: "DUBAI",
    home_emergency_name: "",
    home_emergency_relation: "",
    home_emergency_mobile: "",
    has_relative_in_diez: false,
    relative_name: "",
    relative_relation: "",
    education_level: "",
    university_name: "",
    country_of_education_code: "",
    vendor_staff_no: "",
    diez_employee_no: "",
    deployment_date: "",
    contract_end_date: "",
    business_unit_text: "",
    department_text: "",
    section_text: "",
    job_title_vendor: "",
    supervisor_text: "",
    eid_number: "",
    eid_expiry: "",
    passport_number: "",
    passport_country_code: "",
    passport_expiry: "",
    visa_number: "",
    visa_expiry: "",
    declaration_signed: false,
    declaration_date: "",
  });

  const locked = !["DRAFT", "SENT_BACK"].includes(status);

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

  const setField = (key: string, val: string | boolean, uppercase = false) => {
    setForm((prev) => ({
      ...prev,
      [key]: uppercase && typeof val === "string" ? val.toUpperCase() : val,
    }));
  };

  const persistDraft = async (override?: Record<string, unknown>) => {
    if (locked) return subId;
    setSaving(true);
    setError("");
    const payload = { ...form, ...(override || {}) };
    if (!payload.full_name && (payload.first_name || payload.last_name)) {
      payload.full_name = [payload.first_name, payload.middle_name, payload.last_name]
        .filter(Boolean)
        .join(" ")
        .toUpperCase();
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
    if (!startPassport && !startEid) {
      setError("Upload a passport or Emirates ID to start.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      if (startPassport) fd.append("passport", startPassport);
      if (startEid) fd.append("emiratesId", startEid);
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
    setField(chip.field, chip.value, ["first_name", "last_name"].includes(chip.field));
    setSuggestions((prev) => prev.filter((c) => !(c.field === chip.field && c.value === chip.value)));
  };

  const ignoreSuggestion = (chip: OcrChip) => {
    setSuggestions((prev) => prev.filter((c) => !(c.field === chip.field && c.value === chip.value)));
  };

  const goToStep = async (next: number) => {
    if (started && !locked) await persistDraft();
    setStep(Math.max(1, Math.min(8, next)));
  };

  const submitEntry = async () => {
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
      toast.success("Submitted to DIEZ for review.");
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

  const renderInput = (key: string, label: string, opts?: { type?: string; upper?: boolean; placeholder?: string }) => (
    <div className="space-y-1">
      <Label htmlFor={`vf-${key}`} className="text-sm">{label}</Label>
      <Input
        id={`vf-${key}`}
        type={opts?.type || "text"}
        disabled={locked}
        value={String(form[key] ?? "")}
        placeholder={opts?.placeholder}
        onChange={(e) => setField(key, e.target.value, opts?.upper)}
        className="min-h-11"
      />
      {renderChip(key)}
    </div>
  );

  const missingSummary = [
    !form.first_name ? { step: 1, label: "First name" } : null,
    !form.last_name ? { step: 1, label: "Last name" } : null,
    !form.date_of_birth ? { step: 1, label: "Date of birth" } : null,
    !form.mobile ? { step: 2, label: "Mobile number" } : null,
    !form.emergency_name ? { step: 2, label: "UAE emergency contact" } : null,
    !form.vendor_staff_no ? { step: 5, label: "Vendor staff number" } : null,
    !form.eid_number ? { step: 6, label: "Emirates ID number" } : null,
    !form.passport_number ? { step: 6, label: "Passport number" } : null,
    !form.declaration_signed ? { step: 7, label: "Signed Personal Information Form tick" } : null,
  ].filter(Boolean) as Array<{ step: number; label: string }>;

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
            <h1 className="text-xl font-semibold text-foreground">
              {String(form.first_name || form.last_name ? `${form.first_name} ${form.last_name}`.trim() : "New employee")}
            </h1>
            <IntakeStatusBadge kind="entry" code={status} audience="vendor" />
          </div>
        </div>
        {started && !locked && (
          <span className="text-xs text-muted-foreground">
            {saving ? "Saving…" : savedTime ? `Saved ${savedTime}` : ""}
          </span>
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
          <div>
            <strong>Sent back by DIEZ:</strong> {decisionNote}
          </div>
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

      {/* Start choice */}
      {!started ? (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-primary/40 bg-primary/5 p-5">
            <h2 className="text-base font-semibold text-foreground">Start from documents (faster)</h2>
            <p className="text-sm text-muted-foreground">
              Upload the passport and Emirates ID and we&rsquo;ll suggest details for you to confirm.
            </p>
            <div className="space-y-2 text-sm">
              <div>
                <Label htmlFor="start-passport">Passport</Label>
                <input id="start-passport" type="file" accept="image/*,.pdf" onChange={(e) => setStartPassport(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-xs" />
              </div>
              <div>
                <Label htmlFor="start-eid">Emirates ID</Label>
                <input id="start-eid" type="file" accept="image/*,.pdf" onChange={(e) => setStartEid(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-xs" />
              </div>
            </div>
            <Button type="button" className="min-h-11 w-full text-secondary" disabled={busy || (!startPassport && !startEid)} onClick={() => void startFromDocs()}>
              {busy ? "Reading documents…" : "Start from documents"}
            </Button>
          </div>
          <div className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5">
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">Type everything</h2>
              <p className="text-sm text-muted-foreground">
                Fill in the 8 short steps manually and upload documents at step 7.
              </p>
            </div>
            <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => setStarted(true)}>
              Type everything
            </Button>
          </div>
        </section>
      ) : (
        <>
          {/* 8-step stepper */}
          <nav aria-label="Form steps" className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-card p-2">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => void goToStep(s.id)}
                className={`min-h-9 rounded-md px-2.5 text-xs font-medium transition-colors ${
                  step === s.id
                    ? "bg-secondary text-white dark:bg-primary dark:text-secondary"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {s.id}. {s.title}
              </button>
            ))}
          </nav>

          {/* Step content */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              {step}. {STEPS[step - 1].title}
            </h2>

            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {renderInput("title_code", "Salutation (MR / MS / MRS)")}
                {renderInput("first_name", "First name (capitals)", { upper: true })}
                {renderInput("middle_name", "Middle name (capitals)", { upper: true })}
                {renderInput("last_name", "Last name (capitals)", { upper: true })}
                {renderInput("gender", "Gender (M / F)")}
                {renderInput("date_of_birth", "Date of birth", { type: "date" })}
                {renderInput("nationality_code", "Nationality code (e.g. IN, AE)")}
                {renderInput("marital_status", "Marital status (SINGLE / MARRIED)")}
                {String(form.marital_status).toUpperCase() === "MARRIED" &&
                  renderInput("marriage_date", "Marriage date", { type: "date" })}
                {renderInput("religion_code", "Religion")}
                {renderInput("place_of_birth", "Place of birth")}
                {renderInput("country_of_birth_code", "Country of birth code")}
                {renderInput("father_name", "Father's name (capitals)", { upper: true })}
                {renderInput("mother_name", "Mother's name (capitals)", { upper: true })}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {renderInput("mobile", "Mobile (971...)")}
                {renderInput("personal_email", "Personal email", { type: "email" })}
                {renderInput("work_mobile", "Work mobile")}
                {renderInput("work_phone", "Work phone / extension")}
                {renderInput("work_email", "Work email (if any)", { type: "email" })}
                {renderInput("emergency_name", "UAE emergency contact name")}
                {renderInput("emergency_relation", "UAE emergency relation")}
                {renderInput("emergency_mobile", "UAE emergency mobile")}
                {renderInput("emergency_emirate", "UAE emergency emirate")}
                {renderInput("home_emergency_name", "Home-country emergency name")}
                {renderInput("home_emergency_relation", "Home-country emergency relation")}
                {renderInput("home_emergency_mobile", "Home-country emergency mobile")}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox
                    disabled={locked}
                    checked={Boolean(form.has_relative_in_diez)}
                    onCheckedChange={(v) => setField("has_relative_in_diez", Boolean(v))}
                  />
                  <span>Has a relative working in DIEZ</span>
                </label>
                {Boolean(form.has_relative_in_diez) && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {renderInput("relative_name", "Relative name")}
                    {renderInput("relative_relation", "Relative relation")}
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {renderInput("education_level", "Highest qualification (e.g. BACHELOR)")}
                {renderInput("university_name", "University name")}
                {renderInput("country_of_education_code", "Country of education code")}
              </div>
            )}

            {step === 5 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {renderInput("vendor_staff_no", "Vendor staff number")}
                {renderInput("diez_employee_no", "DIEZ employee ID (if existing)")}
                {renderInput("deployment_date", "Date of joining", { type: "date" })}
                {renderInput("contract_end_date", "Contract end date", { type: "date" })}
                {renderInput("business_unit_text", "Business unit")}
                {renderInput("department_text", "Department")}
                {renderInput("section_text", "Section")}
                {renderInput("job_title_vendor", "Position")}
                {renderInput("supervisor_text", "Reporting line / manager")}
              </div>
            )}

            {step === 6 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {renderInput("eid_number", "Emirates ID number")}
                {renderInput("eid_expiry", "Emirates ID expiry", { type: "date" })}
                {renderInput("passport_number", "Passport number")}
                {renderInput("passport_country_code", "Passport issuing country")}
                {renderInput("passport_expiry", "Passport expiry", { type: "date" })}
                {String(form.nationality_code).toUpperCase() !== "AE" && (
                  <>
                    {renderInput("visa_number", "Residency visa number")}
                    {renderInput("visa_expiry", "Residency visa expiry", { type: "date" })}
                  </>
                )}
              </div>
            )}

            {step === 7 && (
              <div className="space-y-3">
                {CHECKLIST.map((item) => {
                  const uploaded = files.filter((f) => f.docTypeCode === item.code || f.requirementCode === item.code);
                  return (
                    <div key={item.code} className="space-y-2 rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.note}</p>
                        </div>
                        {uploaded.length > 0 && (
                          <Badge tone="success">
                            <Check className="size-3" />
                            {uploaded.length} uploaded
                          </Badge>
                        )}
                      </div>

                      {item.code === "PERSONAL_INFO_FORM" && subId && (
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <a
                            href={`/api/intake/vendor/submissions/${encodeURIComponent(subId)}/form.pdf`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-secondary hover:bg-muted/50 dark:text-primary"
                          >
                            <Download className="size-3.5" />
                            Download to sign (PDF)
                          </a>
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                            <Checkbox
                              disabled={locked}
                              checked={Boolean(form.declaration_signed)}
                              onCheckedChange={(v) => setField("declaration_signed", Boolean(v))}
                            />
                            Employee signed the form
                          </label>
                          {Boolean(form.declaration_signed) && (
                            <Input
                              type="date"
                              disabled={locked}
                              aria-label="Date signed"
                              value={String(form.declaration_date || "")}
                              onChange={(e) => setField("declaration_date", e.target.value)}
                              className="h-9 w-40 text-xs"
                            />
                          )}
                        </div>
                      )}

                      {!locked && (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/40">
                          <FileUp className="size-3.5" />
                          Upload file
                          <input
                            type="file"
                            className="sr-only"
                            accept=".pdf,image/png,image/jpeg"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void uploadDoc(item.code, f);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {step === 8 && (
              <div className="space-y-4">
                {missingSummary.length > 0 ? (
                  <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
                    <p className="font-medium text-amber-900 dark:text-amber-200">
                      Still missing before you can submit:
                    </p>
                    <ul className="space-y-1 text-xs">
                      {missingSummary.map((m) => (
                        <li key={m.label}>
                          <button
                            type="button"
                            onClick={() => void goToStep(m.step)}
                            className="underline underline-offset-2 text-amber-900 dark:text-amber-200"
                          >
                            Step {m.step}: {m.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-200">
                    All key details look ready. Submit when you&rsquo;re done.
                  </div>
                )}

                {!locked && (
                  <div className="flex flex-wrap gap-3">
                    <Button type="button" className="min-h-11 text-secondary" disabled={busy} onClick={() => void submitEntry()}>
                      <Send className="size-4" />
                      Submit to DIEZ
                    </Button>
                    <Button type="button" variant="outline" className="min-h-11" asChild>
                      <Link href={`/intake/${encodeURIComponent(token)}/employees`}>
                        Save and finish later
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Step navigation */}
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={step === 1}
              onClick={() => void goToStep(step - 1)}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>
            {step < 8 && (
              <Button type="button" className="min-h-11 text-secondary" onClick={() => void goToStep(step + 1)}>
                Next
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </>
      )}
    </VendorIntakeShell>
  );
}
