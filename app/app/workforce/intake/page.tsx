"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api/axios";
import { Button } from "@/components/ui/button";

interface IntakeRound {
  roundId: string;
  name: string;
  status: string;
  closesAt: string;
  vendorCount: number;
  submissionCount: number;
}

interface IntakeSubmission {
  submission_id: string;
  full_name: string | null;
  vendor_name: string;
  vendor_staff_no: string | null;
  status: string;
  match_result: string | null;
  eidMasked: string | null;
  passportMasked: string | null;
}

interface ImportBatch {
  batchId: string;
  mode: string;
  rowsSelected: number;
  rowsCreated: number;
  rowsLinked: number;
  rowsFailed: number;
  startedAt: string;
}

export default function EmployeeIntakePage() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") || "rounds";

  const [rounds, setRounds] = useState<IntakeRound[]>([]);
  const [submissions, setSubmissions] = useState<IntakeSubmission[]>([]);
  const [imports, setImports] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newRoundName, setNewRoundName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (activeTab: string) => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "review") {
        const res = await api.get<{ items: IntakeSubmission[] }>("/intake/submissions");
        setSubmissions(res.data?.items ?? []);
      } else if (activeTab === "imports") {
        const res = await api.get<{ items: ImportBatch[] }>("/intake/imports");
        setImports(res.data?.items ?? []);
      } else {
        const res = await api.get<{ items: IntakeRound[] }>("/intake/rounds");
        setRounds(res.data?.items ?? []);
      }
    } catch {
      setError("Could not load employee intake data. Check your permissions or try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        if (tab === "review") {
          const res = await api.get<{ items: IntakeSubmission[] }>("/intake/submissions");
          if (!cancelled) setSubmissions(res.data?.items ?? []);
        } else if (tab === "imports") {
          const res = await api.get<{ items: ImportBatch[] }>("/intake/imports");
          if (!cancelled) setImports(res.data?.items ?? []);
        } else {
          const res = await api.get<{ items: IntakeRound[] }>("/intake/rounds");
          if (!cancelled) setRounds(res.data?.items ?? []);
        }
        if (!cancelled) setError("");
      } catch {
        if (!cancelled) {
          setError("Could not load employee intake data. Check your permissions or try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const setTab = (next: string) => router.replace(`/app/workforce/intake?tab=${next}`);

  const createRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoundName.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api.post("/intake/rounds", { name: newRoundName.trim() });
      setNewRoundName("");
      await load("rounds");
    } catch {
      setError("Could not create intake round.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">Employee intake</h1>
        <p className="text-sm text-muted-foreground">
          Collect existing outsourced staff data from vendors, review documents, and import approved entries.
        </p>
      </header>

      <div role="tablist" aria-label="Employee intake sections" className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[
          { key: "rounds", label: "Rounds" },
          { key: "review", label: "Review" },
          { key: "imports", label: "Imports" },
        ].map((item) => (
          <Button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={tab === item.key}
            variant={tab === item.key ? "default" : "outline"}
            className="min-h-11"
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {tab === "rounds" && (
        <section role="tabpanel" className="space-y-4">
          <form onSubmit={createRound} className="flex flex-wrap items-end gap-3 rounded-md border border-border p-4">
            <div className="min-w-64 flex-1 space-y-1">
              <label htmlFor="round-name" className="text-sm font-medium">
                New round name
              </label>
              <input
                id="round-name"
                value={newRoundName}
                onChange={(e) => setNewRoundName(e.target.value)}
                placeholder="e.g. Q1 2027 Outsourced Intake"
                className="min-h-11 w-full rounded-md border border-[var(--field-border,#8F8A80)] bg-background px-3 text-sm"
              />
            </div>
            <Button type="submit" disabled={busy || !newRoundName.trim()} className="min-h-11 text-secondary">
              Create round
            </Button>
          </form>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading rounds…</p>
          ) : rounds.length === 0 ? (
            <p className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No intake rounds yet. Create one above to invite vendors.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3 text-start font-medium">Round</th>
                    <th className="p-3 text-start font-medium">Status</th>
                    <th className="p-3 text-start font-medium">Closes</th>
                    <th className="p-3 text-start font-medium">Vendors</th>
                    <th className="p-3 text-start font-medium">Entries</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r) => (
                    <tr key={r.roundId} className="border-t border-border">
                      <td className="p-3 font-medium"><bdi>{r.name}</bdi></td>
                      <td className="p-3">{r.status}</td>
                      <td className="p-3">{String(r.closesAt).slice(0, 10)}</td>
                      <td className="p-3">{r.vendorCount}</td>
                      <td className="p-3">{r.submissionCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "review" && (
        <section role="tabpanel" className="space-y-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading submissions…</p>
          ) : submissions.length === 0 ? (
            <p className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No employee submissions yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3 text-start font-medium">Name</th>
                    <th className="p-3 text-start font-medium">Vendor</th>
                    <th className="p-3 text-start font-medium">Staff No</th>
                    <th className="p-3 text-start font-medium">Status</th>
                    <th className="p-3 text-start font-medium">Emirates ID</th>
                    <th className="p-3 text-start font-medium">Match</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.submission_id} className="border-t border-border">
                      <td className="p-3 font-medium"><bdi>{s.full_name || "Draft"}</bdi></td>
                      <td className="p-3"><bdi>{s.vendor_name}</bdi></td>
                      <td className="p-3"><bdi>{s.vendor_staff_no || "—"}</bdi></td>
                      <td className="p-3">{s.status}</td>
                      <td className="p-3">{s.eidMasked || "—"}</td>
                      <td className="p-3">{s.match_result || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "imports" && (
        <section role="tabpanel" className="space-y-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading import history…</p>
          ) : imports.length === 0 ? (
            <p className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No import batches yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3 text-start font-medium">Mode</th>
                    <th className="p-3 text-start font-medium">Selected</th>
                    <th className="p-3 text-start font-medium">Created</th>
                    <th className="p-3 text-start font-medium">Linked</th>
                    <th className="p-3 text-start font-medium">Failed</th>
                    <th className="p-3 text-start font-medium">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {imports.map((b) => (
                    <tr key={b.batchId} className="border-t border-border">
                      <td className="p-3 font-medium">{b.mode}</td>
                      <td className="p-3">{b.rowsSelected}</td>
                      <td className="p-3">{b.rowsCreated}</td>
                      <td className="p-3">{b.rowsLinked}</td>
                      <td className="p-3">{b.rowsFailed}</td>
                      <td className="p-3">{String(b.startedAt).slice(0, 16).replace("T", " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
