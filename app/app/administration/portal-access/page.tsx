"use client";
import { useState } from "react";
import { portalAccessBulk, type PortalBulkResult } from "@/lib/api/employees";
import { Button } from "@/components/ui/button";
const resultLabels: Record<string, string> = {
  CREATE: "Will create a login",
  EXISTS: "Login already exists",
  CREATED: "Login created",
  NEEDS_WORK_EMAIL: "Work email needed",
  WORK_EMAIL_SHARED: "Work email shared by employees",
  SEND: "Ready to send",
  SENT: "Invitation sent",
  INVITATION_FAILED: "Delivery failed — retry after delivery is configured",
  ACTIVE: "Already active",
  DISABLED: "Access disabled",
  LOCKED: "Account locked",
  ALREADY_INVITED: "Already invited",
  ALREADY_SENT: "Invitation already sent",
  IN_PROGRESS: "Delivery in progress",
  NEEDS_PROVISIONING: "Create the login first",
  FAILED: "Could not complete — retry",
};
export default function PortalAccessBulkPage() {
  const [action, setAction] = useState<"PROVISION" | "INVITE">("PROVISION"),
    [data, setData] = useState<PortalBulkResult | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [batch, setBatch] = useState<string | null>(null),
    [cursor, setCursor] = useState<string | undefined>();
  async function run(apply: boolean, next = false) {
    setBusy(true);
    setError("");
    try {
      const id = batch ?? crypto.randomUUID();
      setBatch(id);
      const result = await portalAccessBulk({
        action,
        apply,
        batchId: id,
        cursor: next ? (data?.nextCursor ?? undefined) : cursor,
      });
      if (next) setCursor(data?.nextCursor ?? undefined);
      setData(result);
    } catch {
      setError(
        "The batch could not be completed. Retry resumes the same batch.",
      );
    } finally {
      setBusy(false);
    }
  }
  function csv() {
    if (!data) return;
    const value =
      "employee_code,result\n" +
      data.rows
        .map((r) =>
          [r.employeeCode, r.result]
            .map(
              (v) =>
                '"' + v.replaceAll('"', '""').replace(/^[=+@-]/, "'$&") + '"',
            )
            .join(","),
        )
        .join("\n");
    const url = URL.createObjectURL(new Blob([value], { type: "text/csv" })),
      a = document.createElement("a");
    a.href = url;
    a.download = "portal-access-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Portal access</h1>
      <p>
        Preview up to 500 employees at a time. Creating logins does not send
        invitations. Sending is throttled and can be retried.
      </p>
      <label>
        Action{" "}
        <select
          className="border rounded p-2"
          value={action}
          disabled={busy}
          onChange={(e) => {
            setAction(e.target.value as typeof action);
            setData(null);
            setBatch(null);
            setCursor(undefined);
          }}
        >
          <option value="PROVISION">Create missing logins</option>
          <option value="INVITE">Send invitations</option>
        </select>
      </label>
      <div className="flex gap-2">
        <Button disabled={busy} onClick={() => run(false)}>
          Preview
        </Button>
        <Button disabled={busy || !data?.dryRun} onClick={() => run(true)}>
          Apply previewed batch
        </Button>
        {data?.nextCursor && (
          <Button disabled={busy} onClick={() => run(false, true)}>
            Preview next batch
          </Button>
        )}
        {data && <Button onClick={csv}>Download results</Button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <p>
            {data.dryRun ? "Preview" : "Completed"} · {data.rows.length}{" "}
            employees
          </p>
          <dl className="flex gap-4">
            {Object.entries(data.counts).map(([code, count]) => (
              <div key={code}>
                <dt>{resultLabels[code] ?? "Other"}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
          <table className="w-full text-left">
            <thead>
              <tr>
                <th>Employee code</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.employeeId}>
                  <td>{r.employeeCode}</td>
                  <td>{resultLabels[r.result] ?? "Other"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
