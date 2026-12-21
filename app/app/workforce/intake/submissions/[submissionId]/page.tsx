"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api/axios";
import { Button } from "@/components/ui/button";

interface SubmissionFile {
  fileId: string;
  docTypeCode: string;
  requirementCode: string | null;
  originalFilename: string;
  isAttested: boolean;
  originalSightedAt: string | null;
}

interface SubmissionDetail {
  submission_id: string;
  full_name: string | null;
  vendor_name: string;
  status: string;
  match_result: string | null;
  eidMasked: string | null;
  passportMasked: string | null;
  photo_criteria_ok: boolean;
  has_relative_in_diez: boolean;
  relative_name: string | null;
  relative_relation: string | null;
  decision_note: string | null;
  files: SubmissionFile[];
  suggestions?: {
    orgUnit?: { orgUnitId: string; name: string } | null;
    designationText?: string | null;
    managerText?: string | null;
    workEmail?: string | null;
    employeeNumber?: string | null;
  };
}

export default function IntakeSubmissionDetailPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const router = useRouter();
  const [entry, setEntry] = useState<SubmissionDetail | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    try {
      const res = await api.get<SubmissionDetail>(`/intake/submissions/${encodeURIComponent(submissionId)}`);
      setEntry(res.data);
      setError("");
    } catch {
      setError("Could not load submission.");
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get<SubmissionDetail>(`/intake/submissions/${encodeURIComponent(submissionId)}`)
      .then((res) => {
        if (active) setEntry(res.data);
      })
      .catch(() => {
        if (active) setError("Could not load submission.");
      });
    return () => {
      active = false;
    };
  }, [submissionId]);

  const togglePhoto = async (checked: boolean) => {
    setBusy(true);
    try {
      await api.put(`/intake/submissions/${submissionId}/hr`, { photoCriteriaOk: checked });
      await reload();
    } catch {
      setError("Could not update photo criteria check.");
    } finally {
      setBusy(false);
    }
  };

  const markSighted = async (fileId: string) => {
    setBusy(true);
    try {
      await api.post(`/intake/submissions/${submissionId}/files/${fileId}/sighted`);
      await reload();
    } catch {
      setError("Could not record attested original sighting.");
    } finally {
      setBusy(false);
    }
  };

  const decide = async (decision: "APPROVE" | "SEND_BACK" | "REJECT") => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/intake/submissions/${submissionId}/decision`, { decision, note: note.trim() || undefined });
      await reload();
    } catch {
      setError("Could not record decision. Check required HR checks and notes.");
    } finally {
      setBusy(false);
    }
  };

  const unseenAttested = (entry?.files ?? []).some((f) => f.isAttested && !f.originalSightedAt);
  const canApprove = Boolean(entry?.photo_criteria_ok) && !unseenAttested;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="space-y-1">
        <Button variant="outline" className="mb-2 min-h-10" onClick={() => router.push("/app/workforce/intake?tab=review")}>
          Back to review queue
        </Button>
        <h1 className="text-2xl font-semibold text-foreground">
          <bdi>{entry?.full_name || "Intake submission"}</bdi>
        </h1>
        {entry && (
          <p className="text-sm text-muted-foreground">
            <bdi>{entry.vendor_name}</bdi> · Status: {entry.status} · EID: {entry.eidMasked || "—"} · Passport: {entry.passportMasked || "—"}
          </p>
        )}
      </div>

      {entry?.match_result && (
        <div role="status" className="rounded-md border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
          Duplicate check: <strong>{entry.match_result}</strong>
        </div>
      )}

      {entry?.has_relative_in_diez && (
        <div role="status" className="rounded-md border border-blue-300 bg-blue-50 p-3 text-sm text-blue-900">
          Relative working in DIEZ: <bdi>{entry.relative_name || "—"}</bdi> ({entry.relative_relation || "—"})
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {entry?.suggestions && (
        <section className="rounded-md border border-border p-4 text-sm">
          <h2 className="mb-2 font-semibold">Suggested HR fields (confirm before approving)</h2>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Org unit</dt><dd>{entry.suggestions.orgUnit?.name || "—"}</dd></div>
            <div><dt className="text-muted-foreground">Designation</dt><dd>{entry.suggestions.designationText || "—"}</dd></div>
            <div><dt className="text-muted-foreground">Manager</dt><dd>{entry.suggestions.managerText || "—"}</dd></div>
            <div><dt className="text-muted-foreground">Work email (optional for outsourced)</dt><dd>{entry.suggestions.workEmail || "—"}</dd></div>
            <div><dt className="text-muted-foreground">Employee number</dt><dd>{entry.suggestions.employeeNumber || "—"}</dd></div>
          </dl>
        </section>
      )}

      <section className="space-y-3 rounded-md border border-border p-4">
        <h2 className="font-semibold">HR checks & documents</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={Boolean(entry?.photo_criteria_ok)}
            disabled={busy}
            onChange={(e) => togglePhoto(e.target.checked)}
            className="h-4 w-4"
          />
          Photo meets the criteria (latest, white background, formal attire for expats)
        </label>
        <ul className="divide-y divide-border text-sm">
          {(entry?.files ?? []).map((f) => (
            <li key={f.fileId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <strong>{f.requirementCode || f.docTypeCode}</strong> — <bdi>{f.originalFilename}</bdi>
              </span>
              {f.isAttested && (
                f.originalSightedAt ? (
                  <span className="text-xs text-emerald-700">Attested original seen</span>
                ) : (
                  <Button type="button" variant="outline" className="min-h-10" disabled={busy} onClick={() => markSighted(f.fileId)}>
                    Attested original seen
                  </Button>
                )
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-md border border-border p-4">
        <label htmlFor="decision-note" className="block text-sm font-medium">
          Decision note (required for Send back or Reject)
        </label>
        <textarea
          id="decision-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-md border border-[var(--field-border,#8F8A80)] bg-background p-3 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy || !canApprove} onClick={() => decide("APPROVE")} className="min-h-11 text-secondary">
            Approve
          </Button>
          <Button type="button" variant="outline" disabled={busy || !note.trim()} onClick={() => decide("SEND_BACK")} className="min-h-11">
            Send back
          </Button>
          <Button type="button" variant="outline" disabled={busy || !note.trim()} onClick={() => decide("REJECT")} className="min-h-11">
            Reject
          </Button>
        </div>
      </section>
    </main>
  );
}
