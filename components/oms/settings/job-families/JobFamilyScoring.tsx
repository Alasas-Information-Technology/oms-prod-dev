"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getJobFamilyWeights, saveJobFamilyWeights } from "@/lib/kscr/api";
import type { KscrJobFamilyWeights, KscrScoringState } from "@/lib/kscr/types";

export const scoringStateLabels: Record<KscrScoringState, string> = {
  OK: "OK",
  NOT_SET: "Not set",
  MISSING_PILLAR: "A pillar is missing",
  TOTAL_NOT_100: "Total is not 100",
};

export function JobFamilyScoring({ familyId, onSaved }: {
  familyId: string;
  onSaved: (state: KscrScoringState) => void;
}) {
  const query = useQuery({
    queryKey: ["job-family-weights", familyId],
    queryFn: () => getJobFamilyWeights(familyId),
  });

  if (query.isPending) return <Skeleton className="h-48 w-full" role="status" aria-label="Loading scoring weights" />;
  if (query.isError) return (
    <div className="space-y-2 py-4">
      <p role="alert" className="text-sm text-destructive">{query.error.message}</p>
      <Button variant="outline" onClick={() => void query.refetch()}>Try again</Button>
    </div>
  );
  return <ScoringForm initial={query.data} onSaved={(state) => { onSaved(state); void query.refetch(); }} />;
}

function ScoringForm({ initial, onSaved }: {
  initial: KscrJobFamilyWeights;
  onSaved: (state: KscrScoringState) => void;
}) {
  const [detail, setDetail] = useState(initial);
  const [weights, setWeights] = useState(() => Object.fromEntries(initial.pillars.map(
    (pillar) => [pillar.pillarCode, pillar.weightPct?.toFixed(1) ?? ""],
  )));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const total = Object.values(weights).reduce((sum, value) => sum + (Number(value) || 0), 0);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const optionalNumber = (name: string) => {
      const value = fields.get(name);
      return value == null || value === "" ? null : Number(value);
    };
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const updated = await saveJobFamilyWeights(detail.jobFamilyId, {
        weights: detail.pillars.map(({ pillarCode }) => ({
          pillarCode,
          weightPct: Number(weights[pillarCode]),
          minPassingScore: optionalNumber(`pass-${pillarCode}`),
        })),
        overallPassMark: optionalNumber("overall"),
        weightingProfile: String(fields.get("profile") ?? "").trim() || null,
        reason: String(fields.get("reason") ?? "").trim(),
      });
      setDetail(updated);
      const reason = form.elements.namedItem("reason");
      if (reason instanceof HTMLInputElement) reason.value = "";
      onSaved(updated.checkState);
      setStatus("Scoring weights saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Scoring weights could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 pb-4">
      <form onSubmit={save} noValidate className="space-y-4">
        <fieldset disabled={saving} className="min-w-0 space-y-4">
          <legend className="text-sm font-medium">Scoring weights · {scoringStateLabels[detail.checkState]}</legend>
          <table className="w-full table-fixed text-sm">
            <thead className="text-left text-muted-foreground">
              <tr><th scope="col" className="w-2/5">Pillar</th><th scope="col">Weight (%)</th><th scope="col">Pass mark</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {detail.pillars.map((pillar) => (
                <tr key={pillar.pillarCode}>
                  <th scope="row" className="py-2 pr-2 text-left font-medium break-words">{pillar.pillarName}</th>
                  <td className="py-2 pr-2">
                    <Input aria-label={`${pillar.pillarName} weight`} type="number" step="0.1" value={weights[pillar.pillarCode]} onChange={(event) => setWeights({ ...weights, [pillar.pillarCode]: event.target.value })} />
                  </td>
                  <td className="py-2">
                    <Input aria-label={`${pillar.pillarName} pass mark`} name={`pass-${pillar.pillarCode}`} type="number" step="1" defaultValue={pillar.minPassingScore ?? ""} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t pt-2 text-sm tabular-nums" aria-live="polite">Total entered: {total.toFixed(1)} of 100</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Overall pass mark" name="overall" type="number" step="1" defaultValue={detail.overallPassMark ?? ""} />
            <Input label="Weighting profile" name="profile" defaultValue={detail.weightingProfile ?? ""} />
          </div>
          <Input label="Reason for change" name="reason" required minLength={3} />
          <Button type="submit" className="min-h-11">{saving ? "Saving…" : "Save scoring weights"}</Button>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <p role="status" className="text-sm text-muted-foreground">{status}</p>
      </form>
      <section className="space-y-2 border-t pt-4">
        <h3 className="font-semibold">Weight history</h3>
        {detail.history.length === 0 ? <p className="text-sm text-muted-foreground">No weight changes recorded yet.</p> : (
          <ol className="divide-y divide-border">
            {detail.history.map((entry, index) => (
              <li key={`${entry.changedAt}-${index}`} className="space-y-1 py-2 text-sm break-words">
                <p className="font-medium">{entry.changedBy.displayName} · <time dateTime={entry.changedAt}>{new Date(entry.changedAt).toLocaleString()}</time></p>
                <p>{detail.pillars.find((pillar) => pillar.pillarCode === entry.pillarCode)?.pillarName} {entry.field.replaceAll("_", " ")}: {entry.oldValue ?? "—"} → {entry.newValue ?? "—"}</p>
                <p className="text-muted-foreground">{entry.reason}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
