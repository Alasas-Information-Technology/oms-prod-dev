"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api/axios";
import { Button } from "@/components/ui/button";

interface RoundVendor {
  roundVendorId: string;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  linkState: string;
  lastOpenedAt: string | null;
  submissionCount: number;
}

interface RoundDetail {
  roundId: string;
  name: string;
  instructions: string | null;
  status: string;
  closesAt: string;
  retentionDays: number;
  vendors: RoundVendor[];
}

export default function IntakeRoundDetailPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const router = useRouter();
  const [round, setRound] = useState<RoundDetail | null>(null);
  const [error, setError] = useState("");
  const [oneTimeLink, setOneTimeLink] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    try {
      const res = await api.get<RoundDetail>(`/intake/rounds/${encodeURIComponent(roundId)}`);
      setRound(res.data);
      setError("");
    } catch {
      setError("Could not load intake round.");
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get<RoundDetail>(`/intake/rounds/${encodeURIComponent(roundId)}`)
      .then((res) => {
        if (active) setRound(res.data);
      })
      .catch(() => {
        if (active) setError("Could not load intake round.");
      });
    return () => {
      active = false;
    };
  }, [roundId]);

  const act = async (path: string, body?: object, onLink?: (link: string) => void) => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post(path, body);
      if (onLink && res.data?.link) onLink(String(res.data.link));
      await reload();
    } catch {
      setError("Action failed. Check the round state and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button variant="outline" className="mb-2 min-h-10" onClick={() => router.push("/app/workforce/intake")}>
            Back to rounds
          </Button>
          <h1 className="text-2xl font-semibold text-foreground">{round?.name || "Intake round"}</h1>
          {round && (
            <p className="text-sm text-muted-foreground">
              Status: {round.status} · Closes {String(round.closesAt).slice(0, 10)} · Retention {round.retentionDays} days
            </p>
          )}
        </div>
        {round && (
          <div className="flex flex-wrap gap-2">
            {round.status === "DRAFT" && (
              <Button disabled={busy} onClick={() => act(`/intake/rounds/${roundId}/open`)} className="min-h-11 text-secondary">
                Open round
              </Button>
            )}
            {round.status === "OPEN" && (
              <Button disabled={busy} variant="outline" onClick={() => act(`/intake/rounds/${roundId}/close`)} className="min-h-11">
                Close round
              </Button>
            )}
            <a
              href={`/api/v1/intake/rounds/${encodeURIComponent(roundId)}/export.xlsx`}
              className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
            >
              Export Excel
            </a>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {oneTimeLink && (
        <div role="status" className="space-y-2 rounded-md border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">Copy this link now — it is shown only once:</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="flex-1 break-all rounded bg-background px-2 py-1">{oneTimeLink}</code>
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              onClick={() => navigator.clipboard?.writeText(oneTimeLink)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}

      <section className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-start text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-3 text-start font-medium">Vendor</th>
              <th className="p-3 text-start font-medium">Link state</th>
              <th className="p-3 text-start font-medium">Last opened</th>
              <th className="p-3 text-start font-medium">Entries</th>
              <th className="p-3 text-start font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {!round?.vendors?.length ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted-foreground">
                  No vendors added to this round yet.
                </td>
              </tr>
            ) : (
              round.vendors.map((v) => (
                <tr key={v.roundVendorId} className="border-t border-border">
                  <td className="p-3 font-medium">
                    <bdi>{v.vendorName}</bdi> <span className="text-xs text-muted-foreground">({v.vendorCode})</span>
                  </td>
                  <td className="p-3">{v.linkState}</td>
                  <td className="p-3">{v.lastOpenedAt ? String(v.lastOpenedAt).slice(0, 16).replace("T", " ") : "—"}</td>
                  <td className="p-3">{v.submissionCount}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        disabled={busy}
                        variant="outline"
                        className="min-h-10"
                        onClick={() =>
                          act(`/intake/round-vendors/${v.roundVendorId}/send-link`, undefined, (link) =>
                            setOneTimeLink(link),
                          )
                        }
                      >
                        Send link
                      </Button>
                      <Button
                        type="button"
                        disabled={busy}
                        variant="outline"
                        className="min-h-10"
                        onClick={() => act(`/intake/round-vendors/${v.roundVendorId}/revoke`)}
                      >
                        Revoke
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
