"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  FileText,
  Pencil,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  displayOrNotGiven,
  formatEmiratesIdMask,
  formatIntakeDateDubai,
  formatPassportMask,
  getLocationTypeLabel,
} from "@/lib/intake/labels";

function ageFromDob(dob?: string | null): string | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age -= 1;
  return age >= 0 && age < 120 ? `${age} years` : null;
}

interface SubmissionFile {
  fileId: string;
  docTypeCode: string;
  requirementCode: string | null;
  docTitle: string | null;
  originalFilename: string;
  contentType?: string;
  isAttested: boolean;
  originalSightedAt?: string | null;
}

interface SubmissionDetail {
  submission_id: string;
  vendor_name: string;
  vendor_staff_no: string | null;
  location_type?: string | null;
  status: string;
  match_result: string | null;
  matched_employee_id?: string | null;
  ocr_mismatch_json?: string | null;
  validation_json?: string | null;
  decision_note?: string | null;
  // Vendor fields
  title_code?: string | null;
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  nationality_code?: string | null;
  marital_status?: string | null;
  religion_code?: string | null;
  religion_other?: string | null;
  place_of_birth?: string | null;
  country_of_birth_code?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  mobile?: string | null;
  personal_email?: string | null;
  work_phone?: string | null;
  emergency_name?: string | null;
  emergency_relation?: string | null;
  emergency_mobile?: string | null;
  home_emergency_name?: string | null;
  home_emergency_relation?: string | null;
  home_emergency_mobile?: string | null;
  has_relative_in_diez?: boolean;
  relative_name?: string | null;
  relative_relation?: string | null;
  education_level?: string | null;
  university_name?: string | null;
  country_of_education_code?: string | null;
  education_completion_date?: string | null;
  business_unit_text?: string | null;
  department_text?: string | null;
  job_title_vendor?: string | null;
  deployment_date?: string | null;
  contract_end_date?: string | null;
  eidMasked?: string | null;
  eid_expiry?: string | null;
  nationalIdMasked?: string | null;
  national_id_expiry?: string | null;
  passportMasked?: string | null;
  passport_expiry?: string | null;
  // HR fields
  hr_employee_number?: string | null;
  hr_work_email?: string | null;
  hr_org_unit_id?: string | null;
  hr_designation_ref?: string | null;
  hr_work_arrangement?: string | null;
  photo_criteria_ok?: boolean;
  suggestions?: {
    orgUnit?: { org_unit_id: string; org_name: string } | null;
    designationText?: string | null;
    managerText?: string | null;
    workEmail?: string | null;
    employeeNumber?: string | null;
  };
  files?: SubmissionFile[];
  events?: Array<{
    eventType?: string;
    event_type?: string;
    actorKind?: string;
    actor_kind?: string;
    createdAt?: string;
    created_at?: string;
    note?: string | null;
  }>;
}

const DOC_WORD: Record<string, string> = {
  PHOTO: "Photo",
  PASSPORT: "Passport",
  RESIDENCY_VISA: "Residency visa",
  EMPLOYMENT_CONTRACT: "Employment contract",
  EMIRATES_ID: "Emirates ID",
  NATIONAL_ID: "National ID",
  EDUCATION_CERTIFICATE: "Education certificate",
  MARRIAGE_CERTIFICATE: "Marriage certificate",
  POLICE_CLEARANCE: "Police clearance",
  PERSONAL_INFO_FORM: "Personal info form",
};

const EVENT_WORD: Record<string, string> = {
  SUBMISSION_CREATED: "Entry created by vendor",
  SUBMISSION_UPDATED: "Entry updated by vendor",
  FILE_UPLOADED: "Document uploaded",
  FILE_VIEWED: "Document viewed by HR",
  HR_VENDOR_FIELDS_UPDATED: "Details corrected by HR",
  ATTESTED_ORIGINAL_SIGHTED: "Attested original marked seen",
  APPROVED: "Approved by HR",
  SENT_BACK: "Sent back to vendor",
  REJECTED: "Rejected by HR",
  IMPORTED: "Imported as employee",
  LINKED: "Linked to existing employee",
};

export default function IntakeSubmissionDetailPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const searchParams = useSearchParams();
  const backQuery = searchParams.get("back") || "tab=review";

  const [sub, setSub] = useState<SubmissionDetail | null>(null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  // Collapsible sections & inline edit
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    personal: true,
    contact: true,
    family: false,
    education: false,
    work: true,
    ids: true,
  });
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string>>({});

  // HR fields
  const [hrEmpNo, setHrEmpNo] = useState("");
  const [hrWorkEmail, setHrWorkEmail] = useState("");
  const [hrOrgUnitId, setHrOrgUnitId] = useState("");
  const [hrDesignation, setHrDesignation] = useState("");
  const [hrArrangement, setHrArrangement] = useState("ONSITE");

  // Decision panels
  const [decisionMode, setDecisionMode] = useState<"SEND_BACK" | "REJECT" | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [busy, setBusy] = useState(false);

  // Document preview drawer
  const [previewFile, setPreviewFile] = useState<SubmissionFile | null>(null);
  const [zoom, setZoom] = useState(1);

  const hydrateHr = (d: SubmissionDetail) => {
    setHrEmpNo(d.hr_employee_number || "");
    setHrWorkEmail(d.hr_work_email || "");
    setHrOrgUnitId(d.hr_org_unit_id || "");
    setHrDesignation(d.hr_designation_ref || "");
    setHrArrangement(d.hr_work_arrangement || "ONSITE");
  };

  const reload = useCallback(async () => {
    try {
      const res = await api.get<SubmissionDetail>(`/intake/submissions/${encodeURIComponent(submissionId)}`);
      setSub(res.data);
      hydrateHr(res.data);
      setError("");
    } catch {
      setError("Could not load this entry.");
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [dRes, qRes] = await Promise.all([
          api.get<SubmissionDetail>(`/intake/submissions/${encodeURIComponent(submissionId)}`),
          api.get<{ items: Array<{ submission_id: string }> }>("/intake/submissions"),
        ]);
        if (!cancelled) {
          setSub(dRes.data);
          hydrateHr(dRes.data);
          setQueueIds((qRes.data?.items ?? []).map((x) => x.submission_id));
          setError("");
        }
      } catch {
        if (!cancelled) setError("Could not load this entry.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  const idx = queueIds.findIndex((x) => x.toLowerCase() === String(submissionId).toLowerCase());
  const prevId = idx > 0 ? queueIds[idx - 1] : null;
  const nextId = idx >= 0 && idx < queueIds.length - 1 ? queueIds[idx + 1] : null;

  const ocrWarnings = useMemo(() => {
    try {
      const arr = sub?.ocr_mismatch_json ? JSON.parse(sub.ocr_mismatch_json) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }, [sub]);

  const saveHr = async (patch: Record<string, string | boolean | null>) => {
    setSaveState("saving");
    try {
      await api.put(`/intake/submissions/${encodeURIComponent(submissionId)}/hr`, patch);
      setSaveState("saved");
      await reload();
    } catch {
      setSaveState("idle");
      toast.error("Could not save HR fields.");
    }
  };

  const startEdit = (section: string, fields: Record<string, string | null | undefined>) => {
    const draft: Record<string, string> = {};
    for (const [k, v] of Object.entries(fields)) draft[k] = v ? String(v) : "";
    setEditDraft(draft);
    setEditingSection(section);
    setOpenSections((prev) => ({ ...prev, [section]: true }));
  };

  const saveSectionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/intake/submissions/${encodeURIComponent(submissionId)}`, editDraft);
      toast.success("Correction saved.");
      setEditingSection(null);
      await reload();
    } catch {
      toast.error("Could not save correction.");
    } finally {
      setBusy(false);
    }
  };

  const markSighted = async (fileId: string) => {
    setBusy(true);
    try {
      await api.post(`/intake/submissions/${encodeURIComponent(submissionId)}/files/${encodeURIComponent(fileId)}/sighted`);
      toast.success("Marked attested original as seen.");
      await reload();
    } catch {
      toast.error("Could not mark original as seen.");
    } finally {
      setBusy(false);
    }
  };

  const decide = async (decision: "APPROVE" | "SEND_BACK" | "REJECT") => {
    if (decision !== "APPROVE" && !decisionNote.trim()) {
      toast.error("Enter a note before sending this decision.");
      return;
    }
    setBusy(true);
    try {
      await api.post(`/intake/submissions/${encodeURIComponent(submissionId)}/decision`, {
        decision,
        note: decisionNote.trim() || undefined,
      });
      toast.success(
        decision === "APPROVE"
          ? "Entry approved."
          : decision === "SEND_BACK"
            ? "Sent back to vendor."
            : "Entry rejected.",
      );
      setDecisionMode(null);
      setDecisionNote("");
      await reload();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || "Could not save decision.");
    } finally {
      setBusy(false);
    }
  };

  const attestedFiles = (sub?.files ?? []).filter((f) => f.isAttested);
  const unsightedAttested = attestedFiles.filter((f) => !f.originalSightedAt);
  const hasPhoto = (sub?.files ?? []).some((f) => f.docTypeCode === "PHOTO");
  const missingForApprove = [
    !hrOrgUnitId.trim() ? "org unit" : null,
    !hrDesignation.trim() ? "designation" : null,
    hasPhoto && !sub?.photo_criteria_ok ? "photo check" : null,
    unsightedAttested.length > 0 ? "attested original seen" : null,
  ].filter(Boolean) as string[];
  const canApprove = missingForApprove.length === 0 && !["IMPORTED", "LINKED", "APPROVED"].includes(sub?.status || "");

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <Skeleton className="h-8 w-72" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      </main>
    );
  }

  if (error || !sub) {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <Breadcrumb items={[{ label: "Employee data collection", href: "/app/workforce/intake?tab=review" }, { label: "Entry" }]} />
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error || "Entry not found."}
        </div>
      </main>
    );
  }

  const dobWarning = ocrWarnings.find((w: { field?: string; document?: string }) => w.field === "date_of_birth");
  const toggleSection = (k: string) => setOpenSections((prev) => ({ ...prev, [k]: !prev[k] }));
  const photoFile = (sub.files ?? []).find((f) => f.docTypeCode === "PHOTO");

  const renderSection = (
    key: string,
    title: string,
    rows: Array<{ label: string; value: string; warning?: string | null }>,
    editFields: Record<string, string | null | undefined>,
  ) => (
    <section className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs">
      <div className="flex items-center justify-between gap-2 bg-muted/20 px-4 py-3">
        <button
          type="button"
          onClick={() => toggleSection(key)}
          className="flex flex-1 items-center gap-2 text-start text-sm font-semibold font-display text-foreground cursor-pointer"
          aria-expanded={openSections[key]}
        >
          {openSections[key] ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
          {title}
        </button>
        <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(key, editFields)}>
          <Pencil className="size-3.5" aria-hidden="true" />
          Edit
        </Button>
      </div>
      {openSections[key] && (
        <div className="border-t border-border/60 p-4">
          {editingSection === key ? (
            <form onSubmit={saveSectionEdit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.keys(editDraft).map((field) => (
                  <div key={field} className="space-y-1">
                    <Label htmlFor={`edit-${field}`} className="text-xs capitalize">
                      {field.replace(/_/g, " ")}
                    </Label>
                    <Input
                      id={`edit-${field}`}
                      value={editDraft[field]}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, [field]: e.target.value }))}
                      className="min-h-10"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="text-secondary" disabled={busy}>
                  Save
                </Button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {rows.map((r) => (
                <div key={r.label}>
                  <dt className="text-xs text-muted-foreground">{r.label}</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    <bdi>{r.value}</bdi>
                    {r.warning && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-normal text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        {r.warning}
                      </p>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </section>
  );

  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 pb-28 sm:p-6 lg:pb-6">
      {/* Header */}
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Employee data collection", href: "/app/workforce/intake" },
            { label: "Review queue", href: `/app/workforce/intake?${backQuery}` },
            { label: sub.full_name || "Draft entry" },
          ]}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                <bdi>{sub.full_name || "Draft entry"}</bdi>
              </h1>
              {sub.location_type && (
                <Badge tone="neutral">{getLocationTypeLabel(sub.location_type).hrLabel}</Badge>
              )}
              <IntakeStatusBadge kind="entry" code={sub.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              <bdi>{sub.vendor_name}</bdi>
              {sub.passportMasked ? ` · passport ${formatPassportMask(sub.passportMasked)}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {prevId && (
              <Button asChild variant="outline" size="sm" className="min-h-9">
                <Link href={`/app/workforce/intake/submissions/${encodeURIComponent(prevId)}?back=${encodeURIComponent(backQuery)}`}>
                  <ChevronLeft className="size-4" />
                  Previous
                </Link>
              </Button>
            )}
            {nextId && (
              <Button asChild variant="outline" size="sm" className="min-h-9">
                <Link href={`/app/workforce/intake/submissions/${encodeURIComponent(nextId)}?back=${encodeURIComponent(backQuery)}`}>
                  Next
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Match banner */}
      {sub.match_result && sub.match_result !== "NONE" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              Possible match: <IntakeStatusBadge kind="match" code={sub.match_result} className="ms-1" />
            </span>
          </div>
          {sub.matched_employee_id && (
            <Button asChild variant="outline" size="sm" className="bg-background">
              <Link href={`/app/employees/${encodeURIComponent(sub.matched_employee_id)}`}>
                Open employee
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: vendor data, docs, history */}
        <div className="space-y-4 lg:col-span-2">
          {renderSection(
            "personal",
            "Personal",
            [
              { label: "Full name", value: displayOrNotGiven(sub.full_name) },
              { label: "Gender", value: displayOrNotGiven(sub.gender) },
              {
                label: "Date of birth",
                value: sub.date_of_birth
                  ? `${formatIntakeDateDubai(sub.date_of_birth)}${ageFromDob(sub.date_of_birth) ? ` (${ageFromDob(sub.date_of_birth)})` : ""}`
                  : "Not given",
                warning: dobWarning ? `The ${dobWarning.document} shows a different date of birth.` : null,
              },
              { label: "Nationality", value: displayOrNotGiven(sub.nationality_code) },
              { label: "Marital status", value: displayOrNotGiven(sub.marital_status) },
              {
                label: "Religion",
                value:
                  sub.religion_code?.toUpperCase() === "OTHER" && sub.religion_other
                    ? `Other (${sub.religion_other})`
                    : displayOrNotGiven(sub.religion_code),
              },
            ],
            { first_name: sub.first_name, middle_name: sub.middle_name, last_name: sub.last_name, full_name: sub.full_name },
          )}

          {renderSection(
            "contact",
            "Contact and emergency",
            [
              { label: "Mobile", value: displayOrNotGiven(sub.mobile) },
              { label: "Personal email", value: displayOrNotGiven(sub.personal_email) },
              { label: "UAE emergency contact", value: [sub.emergency_name, sub.emergency_relation, sub.emergency_mobile].filter(Boolean).join(" · ") || "Not given" },
              { label: "Home-country emergency", value: [sub.home_emergency_name, sub.home_emergency_relation, sub.home_emergency_mobile].filter(Boolean).join(" · ") || "Not given" },
            ],
            { mobile: sub.mobile, personal_email: sub.personal_email, work_phone: sub.work_phone },
          )}

          {renderSection(
            "family",
            "Family and relative in DIEZ",
            [
              { label: "Father's name", value: displayOrNotGiven(sub.father_name) },
              { label: "Mother's name", value: displayOrNotGiven(sub.mother_name) },
              { label: "Relative in DIEZ", value: sub.has_relative_in_diez ? [sub.relative_name, sub.relative_relation].filter(Boolean).join(" · ") || "Yes" : "No" },
            ],
            { father_name: sub.father_name, mother_name: sub.mother_name },
          )}

          {renderSection(
            "education",
            "Education",
            [
              { label: "Highest qualification", value: displayOrNotGiven(sub.education_level) },
              { label: "University", value: displayOrNotGiven(sub.university_name) },
              { label: "Country of education", value: displayOrNotGiven(sub.country_of_education_code) },
              {
                label: "Completion date",
                value: sub.education_completion_date
                  ? formatIntakeDateDubai(sub.education_completion_date)
                  : "Not given",
              },
            ],
            { education_level: sub.education_level, university_name: sub.university_name },
          )}

          {renderSection(
            "work",
            "Work at DIEZ (vendor's words)",
            [
              { label: "Business unit", value: displayOrNotGiven(sub.business_unit_text) },
              { label: "Department", value: displayOrNotGiven(sub.department_text) },
              { label: "Position", value: displayOrNotGiven(sub.job_title_vendor) },
              { label: "Joining date", value: sub.deployment_date ? formatIntakeDateDubai(sub.deployment_date) : "Not given" },
            ],
            { business_unit_text: sub.business_unit_text, department_text: sub.department_text, job_title_vendor: sub.job_title_vendor },
          )}

          {renderSection(
            "ids",
            "IDs",
            [
              { label: "Passport", value: sub.passportMasked ? formatPassportMask(sub.passportMasked) : "Not given" },
              { label: "Passport expiry", value: sub.passport_expiry ? formatIntakeDateDubai(sub.passport_expiry) : "Not given" },
              ...(sub.location_type?.toUpperCase() === "OFFSHORE"
                ? [
                    { label: "National ID", value: sub.nationalIdMasked ? formatPassportMask(sub.nationalIdMasked) : "Not given" },
                    { label: "National ID expiry", value: sub.national_id_expiry ? formatIntakeDateDubai(sub.national_id_expiry) : "Not given" },
                  ]
                : []),
              { label: "Emirates ID", value: formatEmiratesIdMask(sub.eidMasked) },
              { label: "Emirates ID expiry", value: sub.eid_expiry ? formatIntakeDateDubai(sub.eid_expiry) : "Not given" },
            ],
            { department_text: sub.department_text },
          )}

          {/* Documents cards */}
          <section className="space-y-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <h2 className="text-sm font-semibold font-display text-foreground">
              Documents ({(sub.files ?? []).length})
            </h2>
            {(sub.files ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {(sub.files ?? []).map((f) => (
                  <button
                    key={f.fileId}
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPreviewFile(f);
                    }}
                    className="flex flex-col items-start gap-1.5 rounded-xl border border-border/70 bg-muted/15 p-3 text-start transition-all hover:border-secondary/40 hover:bg-secondary/5 cursor-pointer"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-secondary/10 text-secondary dark:text-primary">
                        <FileText className="size-4" />
                      </span>
                      {f.isAttested && (
                        <Badge tone={f.originalSightedAt ? "success" : "warning"}>
                          {f.originalSightedAt ? "Original seen" : "Needs check"}
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {DOC_WORD[f.docTypeCode] || f.docTypeCode.replace(/_/g, " ")}
                    </span>
                    <span className="line-clamp-1 text-xs text-muted-foreground">
                      {f.originalFilename}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* History timeline */}
          <section className="space-y-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <h2 className="text-sm font-semibold font-display text-foreground">History</h2>
            {(sub.events ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No history recorded yet.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {(sub.events ?? []).map((ev, i) => {
                  const et = ev.eventType || ev.event_type || "";
                  const ca = ev.createdAt || ev.created_at || "";
                  return (
                    <li key={`${et}-${i}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2 last:border-0 last:pb-0">
                      <span className="inline-flex items-center gap-2 text-foreground">
                        <span className="size-1.5 rounded-full bg-secondary/70 dark:bg-primary" aria-hidden="true" />
                        {EVENT_WORD[et] || et.replace(/_/g, " ").toLowerCase()}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {ca ? formatIntakeDateDubai(ca) : ""}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Right: Sticky HR panel */}
        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="space-y-4 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Complete for DIEZ</h2>
              <span className="text-xs text-muted-foreground">
                {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : ""}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Fields marked * are required.</p>

            <div className="space-y-1.5">
              <Label htmlFor="hr-emp-no" className="text-xs">Employee number</Label>
              <Input
                id="hr-emp-no"
                value={hrEmpNo}
                onChange={(e) => setHrEmpNo(e.target.value)}
                onBlur={() => void saveHr({ hrEmployeeNumber: hrEmpNo.trim() || null })}
                className="min-h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hr-org-unit" className="text-xs">Org unit ID</Label>
              <Input
                id="hr-org-unit"
                value={hrOrgUnitId}
                onChange={(e) => setHrOrgUnitId(e.target.value)}
                onBlur={() => void saveHr({ hrOrgUnitId: hrOrgUnitId.trim() || null })}
                className="min-h-10 font-mono text-xs"
              />
              {sub.suggestions?.orgUnit && hrOrgUnitId !== sub.suggestions.orgUnit.org_unit_id && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-xs">
                  <span className="text-foreground">
                    Suggested: <strong>{sub.suggestions.orgUnit.org_name}</strong>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    onClick={() => {
                      const v = sub.suggestions!.orgUnit!.org_unit_id;
                      setHrOrgUnitId(v);
                      void saveHr({ hrOrgUnitId: v });
                    }}
                  >
                    Use
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hr-designation" className="text-xs">Designation reference</Label>
              <Input
                id="hr-designation"
                value={hrDesignation}
                onChange={(e) => setHrDesignation(e.target.value)}
                onBlur={() => void saveHr({ hrDesignationRef: hrDesignation.trim() || null })}
                className="min-h-10 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hr-work-email" className="text-xs">Work email (optional for outsourced)</Label>
              <Input
                id="hr-work-email"
                value={hrWorkEmail}
                onChange={(e) => setHrWorkEmail(e.target.value)}
                onBlur={() => void saveHr({ hrWorkEmail: hrWorkEmail.trim() || null })}
                className="min-h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hr-arrangement" className="text-xs">Work arrangement</Label>
              <Select
                value={hrArrangement}
                onValueChange={(value) => {
                  setHrArrangement(value);
                  void saveHr({ hrWorkArrangement: value });
                }}
              >
                <SelectTrigger id="hr-arrangement" size="md" className="h-10 w-full text-sm">
                  <SelectValue placeholder="Select arrangement…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ONSITE">On site</SelectItem>
                  <SelectItem value="HYBRID">Hybrid</SelectItem>
                  <SelectItem value="REMOTE">Remote</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>

          {/* Checks */}
          <section className="space-y-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <h2 className="text-sm font-semibold font-display text-foreground">Checks</h2>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox
                id="check-photo-criteria"
                checked={Boolean(sub.photo_criteria_ok)}
                onCheckedChange={(v) => void saveHr({ photoCriteriaOk: Boolean(v) })}
              />
              <span>Photo meets the criteria</span>
              {photoFile && (
                <button
                  type="button"
                  className="ms-auto text-xs text-secondary underline dark:text-primary"
                  onClick={() => setPreviewFile(photoFile)}
                >
                  View
                </button>
              )}
            </label>
            {attestedFiles.map((f) => (
              <div key={f.fileId} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{DOC_WORD[f.docTypeCode] || f.docTypeCode}</span>
                {f.originalSightedAt ? (
                  <Badge tone="success">Seen</Badge>
                ) : (
                  <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void markSighted(f.fileId)}>
                    Mark seen
                  </Button>
                )}
              </div>
            ))}
          </section>

          {/* Decision (desktop card; mobile sticky bottom bar below) */}
          <section className="hidden space-y-3 rounded-xl border border-border/70 bg-card p-4 shadow-xs lg:block">
            <h2 className="text-sm font-semibold font-display text-foreground">Decision</h2>
            <Button
              type="button"
              className="h-10 w-full rounded-lg bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
              disabled={!canApprove || busy}
              onClick={() => void decide("APPROVE")}
            >
              <Check className="size-4" />
              Approve
            </Button>
            {missingForApprove.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Approve needs: {missingForApprove.join(", ")}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setDecisionMode("SEND_BACK")}>
                Send back…
              </Button>
              <Button type="button" variant="outline" onClick={() => setDecisionMode("REJECT")}>
                Reject…
              </Button>
            </div>
            {decisionMode && (
              <div className="space-y-2 border-t border-border pt-3">
                <Label htmlFor="decision-note" className="text-xs">
                  {decisionMode === "SEND_BACK" ? "Note shown to vendor" : "Reason for rejection"}
                </Label>
                <Input
                  id="decision-note"
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  className="min-h-10"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDecisionMode(null)}>
                    Cancel
                  </Button>
                  <Button type="button" size="sm" className="text-secondary" disabled={busy} onClick={() => void decide(decisionMode)}>
                    Confirm
                  </Button>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Mobile sticky bottom decision bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-2 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <Button type="button" variant="outline" size="sm" className="min-h-10 flex-1" onClick={() => setDecisionMode("SEND_BACK")}>
          Send back
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-h-10 flex-1 text-secondary"
          disabled={!canApprove || busy}
          onClick={() => void decide("APPROVE")}
        >
          Approve
        </Button>
      </div>

      {/* Document preview drawer */}
      <Sheet open={Boolean(previewFile)} onOpenChange={(o) => !o && setPreviewFile(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {previewFile ? DOC_WORD[previewFile.docTypeCode] || previewFile.docTypeCode : "Document"}
            </SheetTitle>
            <SheetDescription>{previewFile?.originalFilename}</SheetDescription>
          </SheetHeader>
          {previewFile && (
            <div className="mt-4 space-y-4 px-4 pb-6">
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
                  <ZoomOut className="size-4" aria-hidden="true" />
                </Button>
                <span className="text-xs text-muted-foreground">{Math.round(zoom * 100)}%</span>
                <Button type="button" variant="outline" size="sm" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}>
                  <ZoomIn className="size-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="overflow-auto rounded-md border border-border bg-muted/20 p-2">
                {previewFile.contentType?.startsWith("image/") || /\.(png|jpe?g)$/i.test(previewFile.originalFilename) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/intake/submissions/${encodeURIComponent(submissionId)}/files/${encodeURIComponent(previewFile.fileId)}`}
                    alt={previewFile.originalFilename}
                    style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
                    className="max-w-full rounded"
                  />
                ) : (
                  <iframe
                    title={previewFile.originalFilename}
                    src={`/api/intake/submissions/${encodeURIComponent(submissionId)}/files/${encodeURIComponent(previewFile.fileId)}`}
                    className="h-[60vh] w-full rounded border-0 bg-white"
                  />
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </main>
  );
}
